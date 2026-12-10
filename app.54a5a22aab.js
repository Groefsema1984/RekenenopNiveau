// ===== Op Niveau-app (App Store en Google Play) · © 2026 Op Niveau =====
// De winkel-app zet "OpNiveauApp" in de user-agent. Dan: geen uitleg over het beginscherm, geen betaalknoppen (inStoreApp),
// een knop terug naar alle vakken, en na het koppelen terug naar op-niveau.nl (zo koppelt één link alle vakken achter elkaar).
// Ook vanaf het startscherm op op-niveau.nl/app in de browser (?schil=1): knop terug, voortgang mee terug, Slimme Start.
// Zelfde bestand in Rekenen, Taal, Topo en Typen. Wat per vak anders is, staat in OPN_VAK (src/opnvak.js).
const OPN_APP = /OpNiveauApp/.test((typeof navigator !== 'undefined' && navigator.userAgent) || '');
const OPN_START = 'https://op-niveau.nl/app/?winkel=1';
const OPN_SCHIL = OPN_APP || (() => { try {
  if (/[?&]schil=1/.test(location.search)) sessionStorage.setItem('opn-schil', '1');
  return sessionStorage.getItem('opn-schil') === '1';
} catch (e) { return false; } })();
const OPN_TERUG = (() => { try {
  const t = new URLSearchParams(location.search).get('terug') || '';
  if (/^https:\/\/op-niveau\.nl\/[^\s<>"']*$/.test(t)) sessionStorage.setItem('opn-terug', t);
  return sessionStorage.getItem('opn-terug') || '';
} catch (e) { return ''; } })();
// ?koppelen=1: de app opent dit vak om een koppelcode in te typen (knop op het startscherm van de app)
let OPN_KOPPELEN = OPN_APP && (() => { try { return /[?&]koppelen=1/.test(location.search); } catch (e) { return false; } })();
// Slimme Start (?slim=15): meteen oefenen, een kwartier lang. Daarna terug naar alle vakken.
// Slimme Start voor alle vakken bestaat uit twee delen van 10 minuten: ?slim=10&deel=herhaal&volgend=Taal (eerst herhalen in dit vak),
// daarna via het startscherm ?slim=10&deel=nieuw in een ander vak (nieuwe stof).
(() => { try {
  const q = new URLSearchParams(location.search), m = /^\d+$/.exec(q.get('slim') || '');
  if (m) {
    sessionStorage.setItem('opn-slim-tot', String(Date.now() + Math.min(30, Math.max(5, +m[0])) * 60000)); sessionStorage.setItem('opn-slim-start', '1');
    const deel = q.get('deel'), volgend = q.get('volgend') || '';
    if (deel === 'herhaal' || deel === 'nieuw') sessionStorage.setItem('opn-slim-deel', deel); else sessionStorage.removeItem('opn-slim-deel');
    if (deel === 'herhaal' && /^[A-Za-z &]{2,30}$/.test(volgend)) sessionStorage.setItem('opn-slim-volgend', volgend); else sessionStorage.removeItem('opn-slim-volgend');
  }
} catch (e) { } })();
const opnSlimDeel = () => { try { return sessionStorage.getItem('opn-slim-deel') || ''; } catch (e) { return ''; } };
const opnSlimVolgend = () => { try { return sessionStorage.getItem('opn-slim-volgend') || ''; } catch (e) { return ''; } };
const opnSlimTot = () => { try { return +sessionStorage.getItem('opn-slim-tot') || 0; } catch (e) { return 0; } };
// Gratis instaptoets (?test=1, vanaf het startscherm bij een vak dat nog niet open is): zonder account één keer per vak
// per apparaat de instaptoets (Typen: de proefles). Daarna gaat het vak dicht: uitslag en "vraag je ouder om te koppelen".
// Er gaat niets naar de server; de uitslag (alleen getallen) staat in localStorage 'opn-test-<vak>'. Zie OPN_VAK.test.
let OPN_TEST = OPN_SCHIL && (() => { try {
  if (/[?&]test=1/.test(location.search)) sessionStorage.setItem('opn-test', '1');
  return sessionStorage.getItem('opn-test') === '1';
} catch (e) { return false; } })();
const opnTestSleutel = () => 'opn-test-' + (typeof OPN_VAK !== 'undefined' ? OPN_VAK.id : '');
function opnTestUitslag() { try { return JSON.parse(localStorage.getItem(opnTestSleutel()) || 'null'); } catch (e) { return null; } }
// true: dit scherm is overgenomen door de instaptoets (beginnen of het dichte vak)
function opnTestStap(scherm) {
  const T = typeof OPN_VAK !== 'undefined' && OPN_VAK.test;
  if (!T || typeof document === 'undefined' || !document.body) return false;
  if (T.heeftAccount()) { if (OPN_TEST) { OPN_TEST = false; try { sessionStorage.removeItem('opn-test'); } catch (e) { } } return false; }
  if (scherm === 'gezinKoppel') return false;   // koppelen mag altijd: dan vervangt het account de test
  // gewone browser zonder startscherm: de voorpagina en inloggen blijven gewoon bereikbaar (bijvoorbeeld voor de ouder)
  if (!OPN_SCHIL && ['voorpagina', 'welkom', 'inloggen', 'installeren', 'kopen'].includes(scherm)) return false;
  if (!T.isTest()) {
    if (!OPN_TEST) return false;
    if (!opnTestUitslag()) { setTimeout(() => T.start(), 0); return true; }
    opnTestDicht(); return true;                  // de test is op dit apparaat al gedaan
  }
  if (T.klaar() && !opnTestUitslag()) {
    const u = T.uitslag(); u.t = Date.now();
    try { localStorage.setItem(opnTestSleutel(), JSON.stringify(u)); } catch (e) { }
    if (scherm === T.uitslagScherm) return false;   // eerst de gewone uitslag van de toets laten zien
  }
  if (opnTestUitslag()) { opnTestDicht(); return true; }
  if (!T.mag(scherm)) { setTimeout(() => T.start(), 0); return true; }
  return false;
}
function opnTestDicht() {
  const u = opnTestUitslag() || {}, naam = OPN_VAK.naam || '', wat = OPN_VAK.test.wat || 'instaptoets', el = document.getElementById('app') || document.body;
  const esc2 = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const delen = (u.delen || []).map(([d, n]) => '<li style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:6px 0;border-bottom:1px solid rgba(12,29,72,.1)"><span>' + esc2(d) + '</span><b>' + (typeof n === 'number' ? 'niveau ' + n : esc2(n || '–')) + '</b></li>').join('');
  el.innerHTML = '<div style="max-width:560px;margin:28px auto 90px;padding:0 16px"><div style="background:#fff;border:1px solid rgba(12,29,72,.12);border-radius:18px;padding:24px 20px;text-align:center;box-shadow:0 6px 24px rgba(12,29,72,.08);color:#0C1D48">' +
    '<div style="font:700 12px/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#C8651A">Gratis ' + wat + '</div>' +
    '<h2 style="margin:10px 0 14px">' + (u.t ? 'Je ' + wat + ' voor ' + esc2(naam) + ' is klaar!' : 'Je hebt de ' + wat + ' voor ' + esc2(naam) + ' al gedaan') + '</h2>' +
    (u.n ? '<div style="display:inline-grid;place-items:center;width:110px;height:110px;border-radius:50%;border:10px solid #F28C28;font:800 40px/1 system-ui,sans-serif">' + u.n + '</div><p style="margin:8px 0 0"><b>Jij zit op niveau ' + u.n + '</b> van de 12 niveaus.</p>' : '') +
    (delen ? '<ul style="list-style:none;padding:0;margin:16px auto;max-width:340px;text-align:left">' + delen + '</ul>' : '') +
    '<p style="margin:16px 0 6px">Wil je verder oefenen op jouw niveau? Vraag je ouder of verzorger om ' + esc2(naam) + ' te koppelen.</p>' +
    (OPN_APP ? '' : '<p style="margin:0 0 6px;font-size:15px;color:#4A5578">Voor ouders: op <a href="https://op-niveau.nl/" style="color:#0C1D48;font-weight:700">op-niveau.nl</a> kunt u alle vakken 7 dagen gratis proberen.</p>') +
    '<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px"><button type="button" id="opnTestKoppel" style="font:700 16px system-ui,sans-serif;min-height:48px;border-radius:12px;border:0;background:#F28C28;color:#0C1D48;cursor:pointer">Ik heb een koppelcode</button>' +
    '<a id="opnTestTerug" href="' + esc2(opnStartUrl()) + '" style="font:700 16px/48px system-ui,sans-serif;min-height:48px;border-radius:12px;border:2px solid #0C1D48;color:#0C1D48;text-decoration:none">← Alle vakken</a></div>' +
    '<p style="margin:14px 0 0;font-size:14px;color:#4A5578">De gratis ' + wat + ' kun je één keer per vak doen.</p></div></div>';
  const k = document.getElementById('opnTestKoppel'); if (k) k.onclick = () => { if (typeof go === 'function') go('gezinKoppel'); };
  const a = document.getElementById('opnAlle'); if (a) a.hidden = true;
  window.scrollTo(0, 0);
}
// Het adres van het startscherm, met de voortgang van dit vak erbij (alleen getallen: niveau, procent, per onderdeel).
function opnStartUrl() {
  let u = OPN_APP ? OPN_START : 'https://op-niveau.nl/app/';
  if (location.hostname === 'raw.githack.com') u = 'https://raw.githack.com/Groefsema1984/doorsturen-op-niveau/claude/project-thread-jfgxyj/app/index.html';   // alleen de testlink
  try {
    const v = typeof OPN_VAK !== 'undefined' && OPN_VAK.voortgang && OPN_VAK.voortgang();
    if (v && v.d) u += (u.indexOf('?') > -1 ? '&' : '?') + 'vg=' + [OPN_VAK.id, v.n || 0, Math.round(v.p || 0), v.d.map(x => Math.max(0, Math.min(100, Math.round(x || 0)))).join('.'), Math.max(0, Math.min(999, Math.round(v.h || 0)))].join('~');
  } catch (e) { }
  return u;
}
// na het koppelen (of als dit apparaat al gekoppeld was): terug naar de koppelpagina op op-niveau.nl voor het volgende vak
function opnNaKoppelen() { if (!OPN_TERUG) return false; try { sessionStorage.removeItem('opn-terug'); } catch (e) { } location.href = OPN_TERUG; return true; }
// knop "Alle vakken" (in de winkel-app en vanaf het startscherm, alleen op het beginscherm van het vak).
// reclame: dit scherm is de voorpagina of het koopscherm van het vak (standaard: schermnaam 'voorpagina' of 'kopen').
function opnKnop(scherm, reclame) {
  if (opnTestStap(scherm)) return;
  if (!OPN_SCHIL || typeof document === 'undefined' || !document.body) return;
  if (OPN_KOPPELEN && scherm !== 'gezinKoppel') {
    OPN_KOPPELEN = false;
    const al = typeof S !== 'undefined' && S && S.gezin;
    if (al && opnNaKoppelen()) return;   // al gekoppeld: meteen terug
    if (!al && typeof go === 'function') { setTimeout(() => go('gezinKoppel'), 0); return; }
  }
  if (OPN_APP) {
    // de voorpagina en het koopscherm van een vak (met prijzen en aanmelden) horen niet in de winkel-app: terug naar alle vakken
    if (reclame === undefined ? (scherm === 'voorpagina' || scherm === 'kopen') : reclame) { location.replace(OPN_START); return; }
    // winkelregels: geen links naar prijzen, het ouderportaal of aanmelden, ook niet in het menu of de voettekst
    document.querySelectorAll('a[href]').forEach(l => { if (/prijzen|account\.html|aanmelden|kopen/.test(l.getAttribute('href') || '')) l.style.display = 'none'; });
  }
  // Slimme Start: zodra het kind op het beginscherm van het vak is (ingelogd), meteen beginnen (herhalen of slim oefenen)
  try {
    if (scherm === 'home' && sessionStorage.getItem('opn-slim-start') && typeof OPN_VAK !== 'undefined' && OPN_VAK.slim) {
      sessionStorage.removeItem('opn-slim-start');
      const herhaal = opnSlimDeel() === 'herhaal' && OPN_VAK.herhaal;
      setTimeout(() => herhaal ? OPN_VAK.herhaal() : OPN_VAK.slim(), 0);
    }
  } catch (e) { }
  let a = document.getElementById('opnAlle');
  if (!a) {
    a = document.createElement('a'); a.id = 'opnAlle'; a.textContent = '← Alle vakken';
    a.style.cssText = 'position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:60;background:#0C1D48;color:#fff;font:700 15px/1 system-ui,sans-serif;padding:12px 16px;border-radius:999px;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25)';
    a.onclick = () => { a.href = opnStartUrl(); };
    document.body.appendChild(a);
  }
  a.href = opnStartUrl();
  a.hidden = !['home', 'welkom', 'voorpagina', 'instapIntro'].includes(scherm);
  opnSlimBalk();
}
// Knopje rechtsboven tijdens Slimme Start: hoeveel minuten nog, daarna terug naar alle vakken (of door naar deel 2).
function opnSlimBalk() {
  const tot = opnSlimTot(); let b = document.getElementById('opnSlim');
  if (!tot) { if (b) b.hidden = true; return; }
  const deel = opnSlimDeel(), volgend = opnSlimVolgend();
  const klaarUrl = () => { const u = opnStartUrl(); return volgend ? u + (u.indexOf('?') > -1 ? '&' : '?') + 'verder=1' : u; };
  if (!b) {
    b = document.createElement('a'); b.id = 'opnSlim'; b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;right:12px;top:calc(10px + env(safe-area-inset-top));z-index:61;background:#F28C28;color:#0C1D48;font:700 15px/1.2 system-ui,sans-serif;padding:12px 16px;border-radius:999px;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:70vw';
    b.onclick = e => { if (Date.now() < opnSlimTot()) { e.preventDefault(); return; } b.href = klaarUrl(); try { ['opn-slim-tot', 'opn-slim-deel', 'opn-slim-volgend'].forEach(k => sessionStorage.removeItem(k)); } catch (x) { } };
    document.body.appendChild(b);
    setInterval(opnSlimBalk, 20000);
  }
  b.hidden = false;
  const rest = Math.ceil((tot - Date.now()) / 60000);
  const wat = deel === 'herhaal' ? 'Deel 1 · herhalen' : deel === 'nieuw' ? 'Deel 2 · nieuwe stof' : 'Slimme Start';
  if (rest > 0) { b.textContent = '⏱ ' + wat + ' · nog ' + rest + ' min'; b.removeAttribute('href'); b.style.pointerEvents = 'none'; b.style.opacity = '.92'; }
  else {
    b.textContent = volgend ? '✓ Deel 1 klaar! Door naar deel 2: ' + volgend : deel === 'nieuw' ? '✓ Klaar voor vandaag! Terug naar alle vakken' : '✓ Kwartier geoefend! Terug naar alle vakken';
    b.href = klaarUrl(); b.style.pointerEvents = 'auto'; b.style.opacity = '1';
  }
}

// ===== Master-ontwikkelaarsinlog van Op Niveau (in alle apps precies hetzelfde bestand) =====
// Eén persoonlijke code die in elke app alles opent: alle niveaus en levels, alles bekijken, het docentscherm.
// - In de app staat alleen een PBKDF2-hash van de code (SHA-256, 310.000 rondes, eigen zout). De code zelf staat nergens.
// - Intypen kan in elk docent-inlogveld. Daarna blijft dit apparaat ontgrendeld (localStorage 'gs-master').
//   Alle apps op groefsema1984.github.io delen die opslag: één keer inloggen opent ze allemaal.
// - Leerlinggegevens blijven op de server beveiligd: daar staat dezelfde code als scripteigenschap MASTER_CODE.
// - Nieuwe code? node tools/masterhash.js "nieuwe code" en vervang GS_MASTER hieronder in elke app.
const GS_MASTER = { zout:'cd0ea45b5a7fc373660cf7e7f7a0a674', rondes:310000, hash:'7edf4482ebf8427da9021ae98b87919051721583c9256b03bd2612738a856c68' };
const GS_MASTER_KEY = 'gs-master';
const gsMasterNorm = c => String(c||'').trim().toLowerCase();
async function gsMasterCheck(code){
  try{
    const c=gsMasterNorm(code); if(!c||!(window.crypto&&crypto.subtle)) return false;
    const zout=new Uint8Array(GS_MASTER.zout.match(/../g).map(h=>parseInt(h,16)));
    const sleutel=await crypto.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveBits']);
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:zout,iterations:GS_MASTER.rondes},sleutel,256);
    return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,'0')).join('')===GS_MASTER.hash;
  }catch(e){ return false }
}
// code op dit apparaat (alleen gezet na een geslaagde controle)
const gsMasterCode = () => { try{ return localStorage.getItem(GS_MASTER_KEY)||'' }catch(e){ return '' } };
const gsMaster = () => !!gsMasterCode();
// controleert de code; klopt hij, dan wordt dit apparaat ontgrendeld en geeft hij true
async function gsMasterIn(code){
  if(!await gsMasterCheck(code)) return false;
  try{ localStorage.setItem(GS_MASTER_KEY,gsMasterNorm(code)) }catch(e){}
  return true;
}
// vergrendelt dit apparaat weer (in alle apps tegelijk)
function gsMasterUit(){ try{ localStorage.removeItem(GS_MASTER_KEY) }catch(e){} }

// Rekentrainer © 2026 Op Niveau. Alle rechten voorbehouden. Zie LICENSE.
// ===== Rekenen op Niveau · kern: instellingen, hulpfuncties, staat, opslag en synchronisatie =====
const DATA_ENDPOINT_URL = "https://script.google.com/macros/s/AKfycbx06Umt0TrpcQwBXHowIVxfGkeiEKwwZllbfVOJIyvAt5Qq10VjExg_-dSz9HYf89rd/exec";            // URL van de Google Apps Script web-app (leeg = testmodus, alleen op dit apparaat)
const BOUW = '54a5a22aab';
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
const DEV_VLAG='rekenkracht-dev', DEV = (()=>{ try{ const v=localStorage.getItem(DEV_VLAG); return v==='1'||(v===null&&gsMaster()) }catch(e){ return false } })();   // master-inlog (master.js): standaard aan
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
// havo start één niveau lager, vmbo twee. Het doelniveau (eindniveau) hangt af van het schooltype.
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
const DREMPEL = 80;                       // beheersing waarbij een domein "Klaar voor de check" is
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
const rondaf = (x,d=2)=>{ const f=Math.pow(10,d); return Math.round((x+Number.EPSILON*Math.sign(x||1))*f)/f };
const duiz = s => s.replace(/\B(?=(\d{3})+(?!\d))/g,'.');
// getal in Nederlandse notatie: max d decimalen, geen overbodige nullen; duizendtallen met punt (vanaf 10.000)
function nl(x,d=4){
  if(typeof x!=='number'||!isFinite(x)) return String(x);
  const neg=x<0; let s=String(rondaf(Math.abs(x),d));
  if(/e/.test(s)) s=Math.abs(x).toFixed(d).replace(/0+$/,'').replace(/\.$/,'');
  let [h,dd]=s.split('.'); if(h.length>4) h=duiz(h);
  return (neg?'−':'')+h+(dd?','+dd:'');
}
const eur = (x,altijdCent=false) => { const c=Math.abs(rondaf(x,2)%1)>1e-9||altijdCent; const [h,d]=Math.abs(x).toFixed(2).split('.'); return '€ '+(x<0?'−':'')+(h.length>3?duiz(h):h)+(c?','+d:',-') };
const pct = x => nl(x,2)+'%';
function parseGetal(s){
  if(s==null) return NaN;
  s=String(s).trim().replace(/[−–]/g,'-');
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
}
function bewaar(sync=true){
  if(!S) return; S.upd=Date.now();
  try{ const oud=localStorage.getItem(KEY); if(oud) localStorage.setItem(KEY+'-reserve',oud); localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){}
  if(sync) planSync();
}

// ---------- samenvoegen (zelfde regels als server/Code.gs) ----------
const MAX_VELDEN = new Set(['tijd','aantal','goed','max']);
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
  if(typeof a==='number'&&typeof b==='number'){ const v=pad.split('.').pop(); if(MAX_VELDEN.has(v)||pad.startsWith('.week.')||pad.startsWith('.dag.')) return Math.max(a,b) }
  return b;
}
function mergeStaat(p,q){ const [o,n]=(p.upd||0)<=(q.upd||0)?[p,q]:[q,p]; const m=merge(o,n); m.upd=Math.max(o.upd||0,n.upd||0); return m }

// ---------- events (fouten, toetsen) voor de Sheet ----------
function outbox(){ try{ return JSON.parse(localStorage.getItem(OUTBOX)||'[]') }catch(e){ return [] } }
function zetOutbox(l){ try{ localStorage.setItem(OUTBOX,JSON.stringify(l.slice(-800))) }catch(e){} }
function event(ev){ if(!S||demoModus||S.demo) return; ev.eid=ev.eid||eid(); ev.tijd=ev.tijd||Date.now(); const l=outbox(); l.push(ev); zetOutbox(l); planSync(4000,ev.t==='toets') }

// ---------- server ----------
const serverModus = ()=>!!DATA_ENDPOINT_URL||!!(S&&S.srv);
// welke server: docentacties naar de server van de docentcode, leerlingacties naar die van de leerling (pilot) of de gewone
function serverUrl(data){ if(data&&data.docentcode!==undefined) return (typeof DOC!=='undefined'&&DOC.srv)||DATA_ENDPOINT_URL; return (S&&S.srv)||DATA_ENDPOINT_URL }
let syncStatus='lokaal', syncTimer=null, bezig=false, syncTijd=0, syncFout='', demoModus=DEV, syncPoging=0, syncMislukt=0, serverVersie=0;
// De app vraagt om deze versie van server/Code.gs. Is de server ouder, dan ziet de docent een melding in het docentenscherm.
const SERVER_MIN = 3;
async function api(actie,data,url){
  let r; try{ r=await fetch(url||serverUrl(data),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({actie},data))}) }
  catch(e){ throw new Error('Geen verbinding met de server ('+(e.message||e)+')') }
  const t=await r.text(); let j;
  try{ j=JSON.parse(t) }catch(e){ throw new Error('De server gaf geen geldig antwoord (HTTP '+r.status+'). Controleer de implementatie van Code.gs: '+t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,140)) }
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
function planSync(ms=4000,dringend=false){
  if(!serverModus()||!S||!S.id||demoModus||S.demo) return;
  const nu=Date.now(); let wacht=ms; if(!dringend) wacht=Math.max(ms,SYNC_MIN_MS-(nu-syncPoging));
  wacht=Math.max(wacht,syncNietVoor-nu)+Math.floor(Math.random()*(dringend?800:3000));   // na een fout: eerst even wachten
  if(syncTimer&&syncGepland>nu&&syncGepland<=nu+wacht) return;                           // er staat al een eerdere opslag gepland
  clearTimeout(syncTimer); syncGepland=nu+wacht; syncTimer=setTimeout(()=>{ syncTimer=null; sync() },wacht);
}
function laatstVerstuurd(){ try{ return +localStorage.getItem(SYNC_KEY)||0 }catch(e){ return 0 } }
async function sync(){
  if(!serverModus()||!S||!S.id||bezig||demoModus||S.demo) return;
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
    if(j.staat){ const bew={code:S.code,naam:S.naam,srv:S.srv,pilot:S.pilot,pilotNr:S.pilotNr,pilotSchool:S.pilotSchool,gezin:S.gezin,toegang:S.toegang}; S=mergeStaat(S,migreer(j.staat)); S.code=bew.code; if(bew.pilot||bew.gezin) Object.assign(S,bew) }
    if(j.toegang&&typeof gezinStand==='function') gezinStand(j.toegang);
    if(j.steun&&S&&S.gezin&&typeof steunVanServer==='function') steunVanServer(j.steun);
    const nietBewaard=j.toegang&&j.toegang.ok===false;   // gezin zonder lopend abonnement: de server bewaarde niets
    if(j.klasinst) S.klasinst=j.klasinst;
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
let laatsteTik=Date.now(), oefenActief=false;
['pointerdown','keydown'].forEach(e=>document.addEventListener(e,()=>{laatsteTik=Date.now()},{passive:true}));
setInterval(()=>{
  if(!S||!S.id||!oefenActief||document.visibilityState!=='visible'||Date.now()-laatsteTik>IDLE_MS) return;
  S.tijd=(S.tijd||0)+15; const w=weekId(); S.week[w]=(S.week[w]||0)+15; const d=vandaag(); S.dag[d]=(S.dag[d]||0)+15;
  // groeilijn voor de voortgangsgrafiek (docent, later ouders): eens per minuut het niveau met de beheersing erbij, per week
  if(S.niv&&S.tijd%60===0&&typeof groeiNu==='function'){ S.gr=S.gr||{}; S.gr[w]={y:groeiNu(),u:Date.now()} }
  if(S.tijd%120===0) bewaar(); else { try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){} }
},15000);

/* Socialemediaknoppen Op Niveau: in de voettekst van elke site en app, in deze vaste volgorde.
   DIT IS DE ENIGE PLEK MET DE PROFIELLINKS. Dit bestand is in elke Op Niveau-repo precies hetzelfde:
   pas je een link aan, kopieer het bestand dan naar alle repo's (zie de README van op-niveau.nl).
   - TikTok: de gebruikersnaam kan pas na 31-12-2026 worden gewijzigd; pas daarna de link hieronder aan.
   - LinkedIn: bedrijfspagina Op Niveau.
   Iconen: Simple Icons (CC0). Ze nemen de tekstkleur over (currentColor), dus de rustige kleur van de voettekst.
   - Winkels: adressen van de Op Niveau-app in de App Store en Google Play (OP_NIVEAU_WINKELS hieronder).
     LEEG = GEEN KNOPPEN. Vul een adres pas in als de app in Nederland echt te downloaden is. */
var OP_NIVEAU_SOCIAAL = [
  { naam: 'Instagram', url: 'https://www.instagram.com/op_niveau.nl/',
    pad: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077' },
  { naam: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61597145458784',
    pad: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z' },
  { naam: 'TikTok', url: 'https://www.tiktok.com/@taalenrekenenopniveau',
    pad: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
  { naam: 'LinkedIn', url: 'https://www.linkedin.com/company/op-niveau/',
    pad: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' }
];

var OP_NIVEAU_WINKELS = {
  ios: '',       // https://apps.apple.com/nl/app/id6844096679 (in de EU zichtbaar na de controle van de handelaarsgegevens door Apple)
  android: ''    // https://play.google.com/store/apps/details?id=nl.opniveau.app (na goedkeuring door Google)
};

/* De knoppen als HTML, met de winkelknoppen erachter (als die er zijn). Elke link opent in een nieuw tabblad; de naam staat in aria-label en title. */
function sociaalKnoppen() {
  var a = OP_NIVEAU_SOCIAAL.filter(function (s) { return s.url; }).map(function (s) {
    return '<a href="' + s.url + '" target="_blank" rel="noopener noreferrer" aria-label="Op Niveau op ' + s.naam + ' (opent in een nieuw tabblad)" title="' + s.naam + '">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="' + s.pad + '"/></svg></a>';
  }).join('');
  return (a ? '<nav class="on-sociaal" aria-label="Op Niveau op sociale media">' + a + '</nav>' : '') + winkelKnoppen();
}

/* Winkelknoppen (App Store, Google Play). Leeg als er nog geen adres is, of als we al in de app zitten
   (de winkels staan in de app geen verwijzing naar een winkel of de site toe). Op een Apple-apparaat de App Store eerst. */
function winkelKnoppen() {
  var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  if (/OpNiveauApp/.test(ua)) return '';
  var w = typeof OP_NIVEAU_WINKELS === 'object' ? OP_NIVEAU_WINKELS : {};
  var k = [];
  if (w.ios) k.push('<a class="on-winkel" href="' + w.ios + '" target="_blank" rel="noopener" aria-label="Download Op Niveau in de App Store (opent in een nieuw tabblad)"><small>Download in de</small><b>App Store</b></a>');
  if (w.android) k.push('<a class="on-winkel" href="' + w.android + '" target="_blank" rel="noopener" aria-label="Download Op Niveau in Google Play (opent in een nieuw tabblad)"><small>Ontdek het op</small><b>Google Play</b></a>');
  if (k.length > 1 && /Android/.test(ua)) k.reverse();
  return k.length ? '<span class="on-winkels">' + k.join('') + '</span>' : '';
}

/* Statische pagina's: zet de knoppen in elk leeg element met data-sociaal (socials, met de winkelknoppen erbij)
   en data-winkels (alleen winkelknoppen). Een blok met data-winkels-blok staat verborgen (hidden) en
   verschijnt pas als er een winkeladres is; een blok met data-zonder-winkels verdwijnt dan. */
(function () {
  if (typeof document === 'undefined') return;
  function vul() {
    var winkels = winkelKnoppen(), el = document.querySelectorAll('[data-sociaal]'), i;
    for (i = 0; i < el.length; i++) if (!el[i].firstChild) el[i].outerHTML = sociaalKnoppen();
    el = document.querySelectorAll('[data-winkels]');
    for (i = 0; i < el.length; i++) if (!el[i].firstChild) el[i].innerHTML = winkels;
    if (!winkels) return;
    el = document.querySelectorAll('[data-winkels-blok]');
    for (i = 0; i < el.length; i++) el[i].hidden = false;
    el = document.querySelectorAll('[data-zonder-winkels]');
    for (i = 0; i < el.length; i++) el[i].hidden = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vul); else vul();
})();

// ===== Schoolthema's: elke school haar eigen huisstijl in de eigen schoolomgeving =====
// Eén blok per school (sleutel = de twee letters van de schoolcode, zoals bij PILOTS). Het thema is actief:
//  - op de eigen schoolpagina (rekenenopniveau.nl/dekerkuil → ?school=KU), ook vóór het inloggen;
//  - bij een leerling die met een kaartje van die school is ingelogd.
// Op de hoofdsite (rekenenopniveau.nl zonder school) blijft altijd de gewone huisstijl van Rekenen op Niveau.
// Herbruikbaar: Taal op Niveau neemt dit bestand en de logo's in de schoolmappen over (zelfde sleutels, zelfde bestanden).
// Nieuwe school? Voeg een blok toe, zet het logo in <pad>/logo.webp (de map van de schoolpagina) en (optioneel) een lettertype in fonts/. Klaar.
//
// Leesbaarheid (kinderen, Chromebook-schermen): 'hoofd' en alle 'donker'-kleuren halen minstens 4,5:1 contrast op wit
// (WCAG AA). De lichte schoolkleuren ('palet') worden alleen gebruikt voor vlakken en strepen, nooit voor tekst.
// Het opvallende schoollettertype alleen voor grote koppen; gewone tekst blijft in de rustige systeemletter.
const SCHOOLTHEMAS = {
  KU: {
    naam: 'Kindcentrum De Kerkuil', kort: 'De Kerkuil', pad: 'dekerkuil',
    logo: 'dekerkuil/logo.webp', logoAlt: 'Logo Kindcentrum De Kerkuil',
    letter: { naam: 'Slackey', bestand: 'fonts/slackey-latin.woff2' },   // Google Fonts, Apache-licentie: ook de koppen op mijnkerkuil.nl
    hoofd: '#951b81', hoofdDonker: '#7d1a6c',                            // paars uit het logo: 7,6:1 op wit
    palet: ['#951b81', '#94c11f', '#00b4ec', '#f39200'],                 // paars, groen, blauw, oranje (mijnkerkuil.nl)
    donker: ['#7d1a6c', '#4e7a0f', '#0b6f93', '#a85f00'],                // dezelfde kleuren, donker genoeg voor tekst
    achtergrond: '#f8f4f8',
    welkom: 'Rekenen met de Kerkuil'
  },
  // Voorbeeldschool voor folders en promotie (rekenenopniveau.nl/uwschool, code DEMO): laat zien hoe een school
  // er in de eigen huisstijl uitziet, zonder echte schoolnaam. Geen pilot: alleen de demo werkt.
  VB: {
    naam: 'Uw school', kort: 'uw school', pad: 'uwschool', voorbeeld: true,
    logo: 'uwschool/logo.png', logoAlt: 'Voorbeeldlogo van een school',
    hoofd: '#1F6F5C', hoofdDonker: '#185747',                            // groen: 6,4:1 en 8,4:1 op wit
    palet: ['#1F6F5C', '#E0A526', '#3C8DBC', '#D9534F'],
    donker: ['#185747', '#7A5600', '#1F5F86', '#A8322E'],
    achtergrond: '#F3F7F5',
    welkom: 'Rekenen op onze school'
  }
};
function actiefSchoolthema(){
  const p = (typeof S !== 'undefined' && S && S.pilot) || '';
  const k = SCHOOLTHEMAS[p] ? p : (typeof SCHOOL !== 'undefined' ? SCHOOL : '');
  return SCHOOLTHEMAS[k] ? k : '';
}
const schoolthema = () => SCHOOLTHEMAS[actiefSchoolthema()] || null;
// logo als <img>, of niets als er geen schoolthema actief is
const schoolLogo = (klas = '') => { const t = schoolthema(); return t ? `<img class="schoollogo ${klas}" src="${t.logo}" alt="${t.logoAlt}" width="189" height="180" decoding="async">` : '' };
let THEMA_NU = null, THEMA_LOGO_ORIG = null;
function pasSchoolthemaToe(){
  const k = actiefSchoolthema(); if (k === THEMA_NU) return; THEMA_NU = k;
  const b = document.body, oud = document.getElementById('schoolthema-css'), logo = document.querySelector('.topnav .logo');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (logo && THEMA_LOGO_ORIG === null) THEMA_LOGO_ORIG = logo.innerHTML;
  if (oud) oud.remove();
  if (!k){ b.classList.remove('schoolthema'); delete b.dataset.school; if (logo) logo.innerHTML = THEMA_LOGO_ORIG; if (meta) meta.content = '#0C1D48'; return; }
  const t = SCHOOLTHEMAS[k], st = document.createElement('style'); st.id = 'schoolthema-css';
  st.textContent = (t.letter ? `@font-face{font-family:'${t.letter.naam}';font-style:normal;font-weight:400;font-display:swap;src:url(${t.letter.bestand}) format('woff2')}` : '') +
    `body.schoolthema{--acc:${t.hoofd};--knop:${t.hoofdDonker};--bg:${t.achtergrond};--school:${t.hoofd};` +
    t.palet.map((c, i) => `--p${i + 1}:${c};`).join('') + t.donker.map((c, i) => `--d${i + 1}:${c};`).join('') +
    `--display:${t.letter ? `'${t.letter.naam}',` : ''}var(--kop)}` +
    `body.schoolthema.th-nacht{--bg:#16121a;--knop:#e7a3dc;--acc:#d27cc6}`;
  document.head.appendChild(st);
  b.classList.add('schoolthema'); b.dataset.school = k.toLowerCase();
  if (meta) meta.content = t.hoofd;
  if (logo) logo.innerHTML = `<img src="${t.logo}" alt="" width="189" height="180"><span class="lw"><b>Rekenen op <i>Niveau</i></b><small>${t.naam}</small></span>`;
}

// ===== Functionele figuren (SVG): verhoudingsbalk, -tabel, getallenlijn, breukstrook, meetkunde en grafieken =====
const FIG = {
  wrap:(inner,w,h,extra='')=>`<svg class="fig" viewBox="0 0 ${w} ${h}" role="img" ${extra} xmlns="http://www.w3.org/2000/svg">${inner}</svg>`,
  t:(x,y,s,o={})=>`<text x="${x}" y="${y}" text-anchor="${o.a||'middle'}" class="${o.c||''}" ${o.fs?`font-size="${o.fs}"`:''}>${esc(s)}</text>`,

  // verhoudingsbalk: delen [{w:aandeel,label,k:'acc'|'zacht'|'goed'|'fout'}], boven: label boven totale balk
  balk(delen,boven=''){
    const W=560,H=boven?110:84,x0=10,bw=540; const tot=delen.reduce((s,d)=>s+d.w,0); let x=x0,o='';
    if(boven) o+=`<path d="M${x0} 28 v-8 h${bw} v8" class="lijn"/>`+FIG.t(x0+bw/2,14,boven);
    const y=boven?34:10;
    delen.forEach((d,i)=>{ const w=bw*d.w/tot; o+=`<rect x="${x}" y="${y}" width="${w}" height="44" class="vlak ${d.k||(i%2?'b':'a')}"/>`+FIG.t(x+w/2,y+27,d.label||'',{c:'op'}); if(d.onder) o+=FIG.t(x+w/2,y+66,d.onder,{c:'zacht'}); x+=w });
    return FIG.wrap(o,W,H+(delen.some(d=>d.onder)?18:0));
  },
  // breukstrook: n gelijke stukken, k gekleurd
  strook(k,n,label=''){
    const W=560,bw=540,w=bw/n; let o='';
    for(let i=0;i<n;i++) o+=`<rect x="${10+i*w}" y="10" width="${w}" height="40" class="vlak ${i<k?'a':'leeg'}"/>`;
    if(label) o+=FIG.t(280,74,label,{c:'zacht'});
    return FIG.wrap(o,W,label?84:60);
  },
  // getallenlijn van a tot b met streepjes elke s; punten [{x,label,k}]
  lijn(a,b,s,punten=[],labelsElke=1){
    const W=580,x0=20,x1=560,X=v=>x0+(v-a)/(b-a)*(x1-x0); let o=`<line x1="${x0}" y1="40" x2="${x1}" y2="40" class="ax"/>`;
    let i=0; for(let v=a; v<=b+1e-9; v=rondaf(v+s,6),i++){ o+=`<line x1="${X(v)}" y1="32" x2="${X(v)}" y2="48" class="ax"/>`; if(i%labelsElke===0) o+=FIG.t(X(v),70,nl(v),{c:'zacht',fs:15}) }
    punten.forEach(p=>{ o+=`<circle cx="${X(p.x)}" cy="40" r="7" class="pt ${p.k||''}"/>`+(p.label?FIG.t(X(p.x),20,p.label,{fs:16}):'') });
    return FIG.wrap(o,W,82);
  },
  // rechthoek met maten
  rechthoek(b,h,lb,lh,opt={}){
    const sc=Math.min(360/b,170/h), w=b*sc, hh=h*sc, x=(460-w)/2, y=20;
    let o=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" class="vlak ${opt.leeg?'leeg':'a'}"/>`;
    o+=FIG.t(x+w/2,y+hh+26,lb)+FIG.t(x+w+10,y+hh/2+6,lh,{a:'start'});
    return FIG.wrap(o,460,hh+56);
  },
  // L-vorm: buitenmaat B×H met een rechthoek bw×bh weggesneden rechtsboven
  lvorm(B,H,bw,bh,lab){
    const sc=Math.min(360/B,190/H), X=v=>50+v*sc, Y=v=>20+v*sc;
    const p=`M${X(0)} ${Y(0)} H${X(B-bw)} V${Y(bh)} H${X(B)} V${Y(H)} H${X(0)} Z`;
    let o=`<path d="${p}" class="vlak a"/>`;
    o+=FIG.t((X(0)+X(B))/2,Y(H)+26,lab.B)+FIG.t(X(0)-10,(Y(0)+Y(H))/2+6,lab.H,{a:'end'})+FIG.t((X(0)+X(B-bw))/2,Y(0)-6,lab.top||'')+FIG.t(X(B)+10,(Y(bh)+Y(H))/2+6,lab.r||'',{a:'start'});
    return FIG.wrap(o,480,H*sc+60);
  },
  // rechthoekige driehoek met rechthoekszijden a (horizontaal) en b (verticaal)
  driehoek(a,b,la,lb,lc){
    const sc=Math.min(320/a,180/b), w=a*sc, h=b*sc, x=70, y=20;
    let o=`<path d="M${x} ${y} L${x} ${y+h} L${x+w} ${y+h} Z" class="vlak a"/><path d="M${x} ${y+h-16} h16 v16" class="lijn"/>`;
    o+=FIG.t(x+w/2,y+h+26,la)+FIG.t(x-10,y+h/2+6,lb,{a:'end'})+FIG.t(x+w/2+14,y+h/2-8,lc,{a:'start'});
    return FIG.wrap(o,460,h+56);
  },
  cirkel(r,label){
    return FIG.wrap(`<circle cx="120" cy="100" r="80" class="vlak a"/><line x1="120" y1="100" x2="200" y2="100" class="lijn"/><circle cx="120" cy="100" r="4" class="pt"/>`+FIG.t(160,92,label),260,200);
  },
  // balk (3D) l×b×h
  doos(l,b,h,ll,lb,lh){
    const d=40,w=220,hh=110,x=40,y=60;
    let o=`<path d="M${x} ${y} h${w} v${hh} h-${w} Z" class="vlak a"/><path d="M${x} ${y} l${d} -${d} h${w} l-${d} ${d} Z" class="vlak b"/><path d="M${x+w} ${y} l${d} -${d} v${hh} l-${d} ${d} Z" class="vlak c"/>`;
    o+=FIG.t(x+w/2,y+hh+26,ll)+FIG.t(x+w+d/2+12,y+hh-6,lb,{a:'start'})+FIG.t(x-10,y+hh/2+6,lh,{a:'end'});
    return FIG.wrap(o,360,y+hh+40);
  },
  // lijngrafiek: series [{punten:[[x,y]...],naam,k}], as {xmax,ymax,xs,ys,xl,yl}
  grafiek(series,as){
    const W=560,H=320,L=60,R=20,T=20,B=50, X=v=>L+(v-(as.xmin||0))/(as.xmax-(as.xmin||0))*(W-L-R), Y=v=>H-B-(v-(as.ymin||0))/(as.ymax-(as.ymin||0))*(H-T-B);
    let o='';
    for(let v=as.ymin||0; v<=as.ymax+1e-9; v=rondaf(v+as.ys,6)) o+=`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="rast"/>`+FIG.t(L-8,Y(v)+5,nl(v),{a:'end',c:'zacht',fs:14});
    for(let v=as.xmin||0; v<=as.xmax+1e-9; v=rondaf(v+as.xs,6)) o+=`<line x1="${X(v)}" y1="${T}" x2="${X(v)}" y2="${H-B}" class="rast"/>`+FIG.t(X(v),H-B+20,as.xlab?as.xlab(v):nl(v),{c:'zacht',fs:14});
    o+=`<line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" class="ax"/><line x1="${L}" y1="${T}" x2="${L}" y2="${H-B}" class="ax"/>`;
    o+=FIG.t((L+W-R)/2,H-8,as.xl||'',{fs:15})+`<text x="14" y="${(T+H-B)/2}" transform="rotate(-90 14 ${(T+H-B)/2})" text-anchor="middle" font-size="15">${esc(as.yl||'')}</text>`;
    series.forEach((s,i)=>{ o+=`<polyline points="${s.punten.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" class="serie s${i}" fill="none"/>`+s.punten.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" class="pt s${i}"/>`).join('') });
    if(series.length>1) o+=series.map((s,i)=>`<rect x="${L+10+i*150}" y="${T+4}" width="14" height="14" class="leg s${i}"/>`+FIG.t(L+30+i*150,T+16,s.naam,{a:'start',fs:14})).join('');
    return FIG.wrap(o,W,H);
  },
  staaf(labels,waarden,as){
    const W=560,H=300,L=56,R=16,T=16,B=46,n=labels.length,bw=(W-L-R)/n,y0=as.ymin||0, Y=v=>H-B-(v-y0)/(as.ymax-y0)*(H-T-B);
    let o='';
    for(let v=y0; v<=as.ymax+1e-9; v=rondaf(v+as.ys,6)) o+=`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="rast"/>`+FIG.t(L-8,Y(v)+5,nl(v),{a:'end',c:'zacht',fs:14});
    labels.forEach((l,i)=>{ o+=`<rect x="${L+i*bw+bw*.18}" y="${Y(waarden[i])}" width="${bw*.64}" height="${Y(y0)-Y(waarden[i])}" class="vlak a"/>`+FIG.t(L+i*bw+bw/2,H-B+20,l,{fs:14}) });
    o+=`<line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" class="ax"/>`+`<text x="14" y="${(T+H-B)/2}" transform="rotate(-90 14 ${(T+H-B)/2})" text-anchor="middle" font-size="15">${esc(as.yl||'')}</text>`;
    return FIG.wrap(o,W,H);
  },
  taart(delen){ // [{w,label}]
    const tot=delen.reduce((s,d)=>s+d.w,0); let a=-Math.PI/2,o='';
    delen.forEach((d,i)=>{ const b=a+2*Math.PI*d.w/tot, gr=b-a>Math.PI?1:0, x1=130+100*Math.cos(a),y1=120+100*Math.sin(a),x2=130+100*Math.cos(b),y2=120+100*Math.sin(b);
      o+=`<path d="M130 120 L${x1} ${y1} A100 100 0 ${gr} 1 ${x2} ${y2} Z" class="vlak t${i%5}"/>`; const m=(a+b)/2; o+=FIG.t(130+64*Math.cos(m),120+64*Math.sin(m)+5,d.kort||'',{c:'op',fs:14}); a=b });
    o+=delen.map((d,i)=>`<rect x="260" y="${30+i*28}" width="16" height="16" class="vlak t${i%5}"/>`+FIG.t(284,43+i*28,d.label,{a:'start',fs:15})).join('');
    return FIG.wrap(o,480,240);
  },
  // schaallijn: lijnstuk met label
  // dubbele getallenlijn: twee grootheden boven elkaar, kolommen = [[waarde boven, waarde onder], ...]
  dubbel(kop,kol){
    const W=600,x0=120,x1=575; kol=kol.filter((c,i)=>kol.findIndex(d=>d[0]===c[0])===i);
    const max=Math.max(...kol.map(c=>Math.abs(Number(c[0]))||0))||1; const X=v=>x0+(Number(v)/max)*(x1-x0);
    const lab=v=>v===null?'?':typeof v==='number'?nl(v):String(v);
    let o=`<line x1="${x0}" y1="44" x2="${x1}" y2="44" class="ax"/><line x1="${x0}" y1="96" x2="${x1}" y2="96" class="ax"/>`+FIG.t(8,49,kop[0],{a:'start',c:'zacht',fs:14})+FIG.t(8,101,kop[1],{a:'start',c:'zacht',fs:14});
    o+=`<line x1="${x0}" y1="38" x2="${x0}" y2="102" class="lijn"/>`+FIG.t(x0,30,'0',{fs:14})+FIG.t(x0,122,'0',{fs:14});
    kol.forEach((c,i)=>{ const x=X(c[0]); o+=`<line x1="${x}" y1="38" x2="${x}" y2="102" class="${i===kol.length-1?'dik':'lijn'}"/>`+FIG.t(x,30,lab(c[0]),{fs:15})+FIG.t(x,122,lab(c[1]),{fs:15}) });
    return FIG.wrap(o,W,134);
  },
  meetlat(cm,label){
    const w=Math.min(500,cm*40); let o=`<line x1="20" y1="30" x2="${20+w}" y2="30" class="dik"/>`;
    for(let i=0;i<=cm;i++) o+=`<line x1="${20+i*w/cm}" y1="22" x2="${20+i*w/cm}" y2="38" class="lijn"/>`;
    return FIG.wrap(o+FIG.t(20+w/2,62,label),Math.max(260,w+40),74);
  }
};
// verhoudingstabel als html-tabel; cellen met null worden een invulvak (data-i volgnummer)
function vtabelHtml(kop,rijen,invul=false){
  let i=0;
  const cel=v=>v===null?(invul?`<td><input type="text" inputmode="decimal" class="tvak" data-i="${i++}" autocomplete="off"></td>`:'<td class="leeg">…</td>'):`<td>${typeof v==='number'?nl(v):esc(v)}</td>`;
  return `<table class="vtab"><tbody>${kop.map((k,r)=>`<tr><th>${esc(k)}</th>${rijen.map(c=>cel(c[r])).join('')}</tr>`).join('')}</tbody></table>`;
}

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
const ENKELVOUD = {weken:'week',minuten:'minuut',seconden:'seconde',dagen:'dag',jaren:'jaar',bezoeken:'bezoek',films:'film',personen:'persoon',flesjes:'flesje',hokjes:'hokje',stuks:'stuk',graden:'graad','graden onder nul':'graad onder nul',kinderen:'kind',bekers:'beker',zakken:'zak',dozen:'doos',pakken:'pak',keer:'keer'};
const antwTekst = (ld,v,x=ld.antw(v)) => { if(ld.toon) return ld.toon(x,v); let e=eenheidVan(ld,v); if(typeof x!=='number') return String(x); if(Math.abs(x)===1&&ENKELVOUD[e]) e=ENKELVOUD[e]; return e==='€'?eur(x):nl(x)+(e?(e==='%'||e==='°'?e:' '+e):'') };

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
  it.vraag = ld.vraag?ld.vraag(v):'';
  it.fig = ld.fig?ld.fig(v):'';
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
    if(ld.opties){ it.opties=it.r.shuffle(ld.opties(v).map(o=>({t:o[0],goed:!!o[1],fb:o[2]||''}))) }
    else {
      // geen negatieve afleider als het antwoord positief is en negatieve getallen niet bij het leerdoel horen (−10 minuten, −5,67 uur)
      const f=(ld.fouten(v)||[]).filter(x=>typeof x[0]==='number'&&isFinite(x[0])&&Math.abs(x[0]-it.antw)>1e-9&&!(x[0]<0&&it.antw>0&&!ld.negatief));
      const uniek=[]; f.forEach(x=>{ if(!uniek.some(u=>Math.abs(u[0]-x[0])<1e-9)) uniek.push(x) });
      // te weinig misconcepties? vul aan met plausibele getallen (factor 10, of een stap ernaast)
      const a=it.antw, stap=Math.pow(10,Math.max(0,Math.floor(Math.log10(Math.abs(a)||1))-1))*(ld.dec===0?1:1);
      // op de basisschool (Niveau 1–6) bij een heel antwoord alleen hele getallen als opvulling: geen 0,2 knikkers in groep 3
      const heel=Number.isInteger(a)&&ld.niv<=6;
      // groep 3-5 (niveau 1-3) met kleine getallen: geen factor 10 (160 hokjes, 90 knikkers valt meteen af), maar bijna-goed
      const jongKlein=ld.niv<=3&&Math.abs(a)<100;
      for(const x of (jongKlein?[a+stap,a-stap,a+2*stap,a-2*stap,a+10,a-10,a+3*stap]:[a*10,a/10,a+stap,a-stap,a+2*stap,a*2,a-2*stap,a+3*stap])){ if(uniek.length>=3) break; const xr=rondaf(x,ld.dec??2); if(heel&&!Number.isInteger(xr)) continue; if((xr>0||a<=0)&&Math.abs(xr-a)>1e-9&&!uniek.some(u=>Math.abs(u[0]-xr)<1e-9)&&antwTekst(ld,v,xr)!==antwTekst(ld,v)) uniek.push([xr,'']) }
      it.opties=it.r.shuffle([{t:antwTekst(ld,v),goed:true}].concat(uniek.slice(0,3).map(x=>({t:antwTekst(ld,v,x[0]),goed:false,fb:x[1]}))));
    }
  }
  if(vorm==='faded1'||vorm==='faded2'||vorm==='volgorde'){ it.stappen=ld.stappen(v) }
  if(vorm==='faded1'){ const w=ld.waarom?(typeof ld.waarom==='function'?ld.waarom(v):ld.waarom):foutAnalyseVraag(ld,v,it.r);
    it.check={vraag:w.vraag,opties:it.r.shuffle(w.opties.map((t,i)=>({t,goed:i===0})))} }
  if(vorm==='faded2'){ // één lege tussenstap: bij voorkeur niet de laatste
    const kand=it.stappen.map((s,i)=>i).filter(i=>typeof it.stappen[i][1]==='number');
    const midden=kand.filter(i=>i<it.stappen.length-1);
    it.leeg = (midden.length&&it.r.f()<.7)?it.r.pick(midden):kand[kand.length-1];
  }
  if(vorm==='volgorde'){ it.volg=it.r.shuffle(it.stappen.map((s,i)=>i)); if(it.volg.every((x,i)=>x===i)) it.volg.reverse() }
  if(vorm==='sab') it.sab=ld.sab(v);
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
  return `<div class="uitlegblok leeropdracht"><span class="eyebrow">Nieuw! Zo werkt het</span><p>${ld.uitleg}</p>${vb}</div><p class="eyebrow">Nu jij!</p>`;
}
const TREDE_LABEL={faded1:'Voorbeeld',faded2:'Invulsom',open:'Zelf doen',mc:'Kies het goede antwoord',sab:'De Saboteur',tabel:'Verhoudingstabel',volgorde:'Zet in de goede volgorde',koppel:'Koppel',v3:'Drie antwoorden vergelijken',
  kleur:'Kleur in het model',tiklijn:'Tik op de getallenlijn',kies2:'Denkvraag: kies er twee',nietbij:'Denkvraag: wat hoort er niet bij?',vergelijk:'Denkvraag: zonder uitrekenen',cijfer:'Stap voor stap onder elkaar'};
// Contrast bij het uitgewerkte voorbeeld: naast de goede aanpak ook de meest gemaakte denkfout laten zien (goed én fout voorbeeld vergelijken).
function contrastHtml(it){
  try{ const ld=LD[it.ld]; if(!ld.fouten||it.antw==null) return ''; const f=ld.fouten(it.v).find(x=>x&&isFinite(x[0])&&!zelfde(x[0],it.antw,1e-9)&&x[1]); if(!f) return '';
    return `<div class="contrast"><span class="eyebrow">Zo gaat het vaak mis</span><p>Iemand anders komt uit op <b>${antwTekst(ld,it.v,f[0])}</b>. ${f[1]}</p></div>` }catch(e){ return '' }
}
function invoerVak(id,e,extra=''){
  const pre=e==='€'?'<span class="eh">€</span>':''; const post=e&&e!=='€'?`<span class="eh">${esc(e)}</span>`:'';
  return `<div class="reken">${pre}<input type="text" id="${id}" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Jouw antwoord${e?' in '+esc(e):''}" ${extra}>${post}</div>`;
}
function itemHtml(it){
  const ld=LD[it.ld]; let h='';
  const vraag=`<div class="vraag">${it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}`;
  switch(it.vorm){
    case 'open':
      h=vraag;
      if(it.eenheden) h+=`<div class="reken"><input type="text" id="antw" inputmode="decimal" autocomplete="off"><select id="eenh" style="max-width:130px"><option value="">eenheid</option>${it.eenheden.map(e=>`<option>${esc(e)}</option>`).join('')}</select></div>`;
      else h+=invoerVak('antw',it.eenheid);
      break;
    case 'mc':
      h=vraag+`<div class="opties">${it.opties.map((o,i)=>`<button class="optie" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${'ABCD'[i]}</span><span>${o.t}</span></button>`).join('')}</div>`;
      break;
    case 'faded1':
      h=`<div class="uitlegblok"><span class="eyebrow">Zo werkt het</span><p>${ld.uitleg}</p>${modelHtml(it)||vormModel(it)}</div>`+vraag+
        `<ol class="stappen">${it.stappen.map(s=>`<li>${s[0]}</li>`).join('')}</ol>`+contrastHtml(it)+
        `<div class="checkvraag"><b>Checkvraag:</b> ${esc(it.check.vraag)}</div><div class="opties">${it.check.opties.map((o,i)=>`<button class="optie" data-i="${i}" onclick="kiesOptie(${i})"><span class="l">${'ABC'[i]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>`;
      break;
    case 'faded2':
      h=vraag+`<ol class="stappen">${it.stappen.map((s,i)=>i===it.leeg?`<li class="leegstap">${s[0].replace(/\{\?\}|…|\.\.\./,'')}<div style="margin-top:8px">${invoerVak('antw',s[2]||'')}</div></li>`:`<li>${s[0]}</li>`).join('')}</ol><p class="zacht klein">Vul de lege stap in.</p>`;
      break;
    case 'sab':
      h=`<div class="vraag">${it.sab.intro||it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}<p class="zacht">Eén stap bevat een denkfout. Tik op de foute stap en verbeter hem.</p>`+
        `<div class="sabstappen">${it.sab.stappen.map((s,i)=>`<button class="sabstap" data-i="${i}" onclick="kiesSab(${i})"><span class="nr">${i+1}</span><span>${s}</span></button>`).join('')}</div>`+
        `<div id="sabverb" hidden><label class="label">${esc(it.sab.vraag||'Wat is het juiste antwoord?')}</label>${invoerVak('antw',it.sab.eenheid??it.eenheid)}</div>`;
      break;
    case 'tabel':
      h=vraag+`<div class="tabelwrap">${vtabelHtml(it.tab.kop,it.tab.rijen.map((c,ci)=>c.map((x,ri)=>it.tab.leeg.some(l=>l[0]===ci&&l[1]===ri)?null:x)),true)}</div><p class="zacht klein">Vul de lege vakjes in.</p>`;
      break;
    case 'volgorde':
      h=vraag+`<p class="zacht">Tik de stappen aan in de goede volgorde.</p><div class="volgorde" id="volgBron">${it.volg.map(i=>`<button class="vstap" data-i="${i}" onclick="tikVolg(${i})">${it.stappen[i][0]}</button>`).join('')}</div><ol class="stappen" id="volgDoel"></ol><button class="knop zacht klein" onclick="wisVolg()">Opnieuw</button>`;
      break;
    case 'koppel':
      h=`<div class="vraag">${it.kvraag}</div><p class="zacht">Tik links, dan rechts om een paar te maken.</p><div class="koppelgrid"><div>${it.paren.map((p,i)=>`<button class="kp links" data-i="${i}" onclick="tikKop('l',${i})">${p[0]}</button>`).join('')}</div><div>${it.rechts.map(i=>`<button class="kp rechts" data-i="${i}" onclick="tikKop('r',${i})">${it.paren[i][1]}</button>`).join('')}</div></div>`;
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
function tekenKoppel(){
  const kl=['#f08a09','#1b8fb0','#3f8f3a','#7a5bd6','#d6453d','#c49a00'];
  $$('.kp').forEach(b=>{b.style.borderColor='';b.classList.remove('kies');b.querySelector('.kb')?.remove()});
  Object.entries(Q.paar).forEach(([l,r],n)=>{ const c=kl[+l%kl.length]; const bl=$(`.kp.links[data-i="${l}"]`), br=$(`.kp.rechts[data-i="${r}"]`); [bl,br].forEach(b=>{b.style.borderColor=c;b.insertAdjacentHTML('afterbegin',`<i class="kb" style="background:${c}"></i>`)}) });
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

// is er iets ingevuld? (voordat Zeker/Gok werkt)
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
      const x=parseGetal($('#antw').value); gegeven=$('#antw').value+(it.eenheden?' '+$('#eenh').value:'');
      goed=zelfde(x,it.antw,tol);
      if(goed&&it.eenheden&&$('#eenh').value!==it.eenheid){ goed=false; fb=`Het getal klopt, maar de eenheid niet. Het moet <b>${esc(it.eenheid)}</b> zijn.`; mis='eenheid' }
      if(!goed&&!fb&&isNaN(x)) fb='Vul een getal in. Je mag een komma of een punt gebruiken.';
      if(!goed&&!fb&&ld.fouten){ const m=ld.fouten(it.v).find(f=>zelfde(x,f[0],tol)); if(m){ fb=m[1]; mis=m[2]||'misconceptie' } }
      if(!goed&&!fb&&ld.afronding&&zelfde(rondaf(x,0),rondaf(it.antw,0),.5)) fb='Je zit er dichtbij. Let op het afronden.';
      break; }
    case 'mc': case 'faded1': {
      const o=(it.vorm==='mc'?it.opties:it.check.opties)[Q.keuze]; goed=o.goed; gegeven=o.t.replace(/<[^>]+>/g,'');
      if(!goed){ fb=o.fb||''; mis=o.fb?'misconceptie':'' }
      $$('.optie').forEach((b,i)=>{ const oo=(it.vorm==='mc'?it.opties:it.check.opties)[i]; if(oo.goed) b.classList.add('goed'); else if(i===Q.keuze) b.classList.add('fout') });
      break; }
    case 'faded2': {
      const s=it.stappen[it.leeg]; const x=parseGetal($('#antw').value); gegeven=$('#antw').value; goed=zelfde(x,s[1],tol);
      if(!goed) fb=`In deze stap hoort <b>${nl(s[1])}</b>.`;
      break; }
    case 'sab': {
      const x=parseGetal($('#antw').value); const stapGoed=Q.sabStap===it.sab.fout; const dp=(String(it.sab.juist).split('.')[1]||'').length; const valGoed=zelfde(x,it.sab.juist,tol)||(x!==null&&dp<=2&&zelfde(rondaf(x,dp),it.sab.juist,1e-6)); // exact antwoord telt ook als de afronding klopt
      gegeven='stap '+(Q.sabStap+1)+': '+$('#antw').value; goed=stapGoed&&valGoed;
      $$('.sabstap').forEach((b,i)=>{ if(i===it.sab.fout) b.classList.add('goed'); else if(i===Q.sabStap) b.classList.add('fout') });
      if(!stapGoed) fb=`De denkfout zit in stap ${it.sab.fout+1}. ${it.sab.uitleg}`;
      else if(!valGoed) fb=`Goed gezien: stap ${it.sab.fout+1} is fout. ${it.sab.uitleg} Maar je verbetering klopt nog niet.`;
      else fb=it.sab.uitleg;
      break; }
    case 'tabel': {
      const vakken=$$('.tvak'); let alle=true; const lijst=it.tab.leeg.map(([c,r])=>it.tab.rijen[c][r]);
      vakken.forEach((x,i)=>{ const ok=zelfde(parseGetal(x.value),lijst[i],tol); x.classList.add(ok?'goed':'fout'); if(!ok) alle=false });
      goed=alle; gegeven=vakken.map(x=>x.value).join(' | ');
      if(!goed) fb='Niet alle vakjes kloppen. De goede waarden: '+lijst.map(x=>nl(x)).join(', ')+'.';
      break; }
    case 'volgorde': {
      goed=Q.volg.every((x,i)=>x===i); gegeven=Q.volg.map(x=>x+1).join('-');
      if(!goed) fb='De goede volgorde staat hieronder in de uitwerking.';
      break; }
    case 'koppel': {
      goed=it.paren.every((p,i)=>Q.paar[i]===i); gegeven=JSON.stringify(Q.paar);
      $$('.kp.links').forEach(b=>{ const i=+b.dataset.i; b.classList.add(Q.paar[i]===i?'goed':'fout') });
      if(!goed) fb='Goede paren: '+it.paren.map(p=>`${p[0]} ↔ ${p[1]}`).join(' · ');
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
      vak.forEach(x=>{ const i=+x.dataset.i, ok=zelfde(parseGetal(x.value),k.velden[i].juist,1e-9); x.classList.add(ok?'goed':'fout'); if(!ok&&(eerste<0||i<eerste)) eerste=i });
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
function uitwerkingHtml(it){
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
function andersHtml(it){
  const ld=LD[it.ld]; if(!ld.anders) return `<p>${ld.uitleg}</p>`;
  const a=ld.anders(it.v); const o=typeof a==='string'?{tekst:a}:a;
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
  const k=r.pick(f); const eh=typeof ld.eenheid==='string'?ld.eenheid:'';
  const waarde=eh==='€'?eur(k[0]):nl(rondaf(k[0],Math.abs(k[0])<1?4:2))+(eh&&eh!=='€'?(eh==='%'||eh==='°'?'':' ')+eh:'');
  const andere=f.filter(x=>x!==k).map(x=>schoon(x[1]));
  const vul=['Er ging niets mis: dat antwoord is ook goed.','Je mag het antwoord alleen schatten, dus het maakt niet uit.','Er is alleen een tikfout gemaakt bij het overschrijven.'];
  return {vraag:`Stel: je komt bij deze opgave op ${waarde}. Welke denkfout heb je dan gemaakt?`,opties:[schoon(k[1])].concat(andere.slice(0,2)).concat(vul).slice(0,3)};
}

// ===== Adaptieve engine: beheersing, treden, foutenbank (spaced repetition), vraagkeuze en niveau omhoog/omlaag =====
// Gewichten van de beheersing (lopend gemiddelde). Een fout weegt iets minder zwaar dan vroeger (.40/.30), zodat één
// misser een beheerst leerdoel niet meteen van 80% naar 48% gooit (nu 56%). Een goed antwoord bij meerkeuze telt
// voor 60%: daar zit 25% gokkans in. Een goed antwoord na een hint telt als een invulsom.
const GEWICHT = { t3zg:.30, t3zf:.30, t3gg:.20, t3gf:.25, t2g:.15, t2f:.15, t1g:.05, t1f:.08, spg:.15, spf:.25, hint:.10 };
const MC_FACTOR = .6;
const AUTO_SEC = 5;                      // binnen 5 seconden goed (incl. tikken of typen op de iPad) = geautomatiseerd
// Leerdoelen met een open vorm gelden pas als beheerst (80%) na minstens één goed open antwoord. Alleen voor
// leerdoelen die na deze versie voor het eerst geoefend worden (og===0), zodat bestaande voortgang niet zakt.
const heeftOpen = ld => !!(ld&&ld.antw&&!ld.opties);
const ldS = id => S.ld[id] || {b:0,n:0,tr:0,rij:0,frij:0,l:0,u:0};
const domKey = (n,d) => n+'.'+d;

// beheersing van een domein op een niveau = gemiddelde van de leerdoelen (niet geoefend = 0)
const telMee = x => !x.sinds || (S&&S.aangemaakt&&S.aangemaakt>=x.sinds) || ldS(x.id).n>0;   // uitbreiding: ongeoefende nieuwe leerdoelen tellen bij oudere accounts nog niet mee
function domB(n,d){ const l=ldsVan(n,d).filter(telMee); if(!l.length) return 0; return Math.round(l.reduce((s,x)=>s+ldS(x.id).b,0)/l.length) }
function subB(n,d,sub){ const l=ldsVan(n,d,sub).filter(telMee); if(!l.length) return null; return Math.round(l.reduce((s,x)=>s+ldS(x.id).b,0)/l.length) }
function nivB(n){ return Math.round(DOMEINEN.reduce((s,d)=>s+domB(n,d.id),0)/4) }
const medaille = b => [...MEDAILLES].reverse().find(m=>b>=m.min)||null;
function domStatus(n,d){
  if(S.diplomas[n]) return 'beheerst';
  const b=domB(n,d); const x=S.dom[domKey(n,d)]||{};
  if(x.herk&&b<DREMPEL) return 'herkansing';
  return b>=DREMPEL?'check':'oefenen';
}
const toetsOpen = n => DOMEINEN.every(d=>domB(n,d.id)>=DREMPEL) && !S.diplomas[n] && (!S.klasinst||S.klasinst.toetsVrij!==false);
// aandachtspunten: zwakste onderdelen van een domein op het huidige niveau
function aandachtspunten(n,d,max=3){
  return (SUBDOMEINEN[d]||[]).map(s=>({s,b:subB(n,d,s.id)})).filter(x=>x.b!==null&&x.b<DREMPEL).sort((a,b)=>a.b-b.b).slice(0,max);
}

// ---------- verwerken van een antwoord ----------
// res: {goed, zeker(bool|null), gegeven, juist, mis, fouttype}
function verwerk(it,res){
  const ld=LD[it.ld]; const x=Object.assign({},ldS(it.ld)); const nu=Date.now();
  const zelfstandig = it.trede===3 && it.bron!=='instap-oefen';
  // 1. beheersing
  let w;
  if(it.bron==='spiegel') w=res.goed?GEWICHT.spg:GEWICHT.spf;
  else if(it.trede===1) w=res.goed?GEWICHT.t1g:GEWICHT.t1f;
  else if(it.trede===2) w=res.goed?GEWICHT.t2g:GEWICHT.t2f;
  else if(res.metHint) w=res.goed?GEWICHT.hint:GEWICHT.t3gf;
  else if(res.zeker===false) w=res.goed?GEWICHT.t3gg:GEWICHT.t3gf;
  else w=res.goed?GEWICHT.t3zg:GEWICHT.t3zf;
  if(it.trede===1&&!res.goed) w=0;                 // checkvraag fout: geen straf, wel extra uitleg
  if(res.goed&&it.vorm==='mc'&&it.trede===3&&!ld.opties) w*=MC_FACTOR;   // gokkans
  if(x.n===0&&x.og===undefined) x.og=0;
  if(res.goed&&!res.metHint&&it.trede===3&&['open','sab','tabel'].includes(it.vorm)) x.og=(x.og||0)+1;
  x.b = rondaf(x.b + w*((res.goed?100:0)-x.b),1);
  if(x.og===0&&heeftOpen(ld)&&x.b>=DREMPEL) x.b=DREMPEL-1;
  taalladderBij(ld,it,res,x);
  // tempo bij automatiseren (tafels, sommen tot 20): lopend gemiddelde van de tijd bij goede antwoorden, los van de beheersing
  if(ld.auto&&res.goed&&!res.metHint&&it.trede===3&&Q&&Q.t0){ const sec=Math.min(60,(Date.now()-Q.t0)/1000); x.tempo=x.tempo?rondaf(.7*x.tempo+.3*sec,1):rondaf(sec,1); x.snel=(x.snel||0)+(sec<=AUTO_SEC?1:0) }
  if(zelfstandig||it.bron==='spiegel') x.n++;
  // itemanalyse: eerste zelfstandige pogingen (geen herhaling/spiegel) → p-waarde per leerdoel voor de docent
  if(it.trede===3&&!['spiegel','herhaal','instap','onderhoud','succes'].includes(it.bron)){ x.p3=(x.p3||0)+1; if(res.goed) x.g3=(x.g3||0)+1; else if(res.zeker===true) x.zf3=(x.zf3||0)+1 }
  // 2. treden (faded examples)
  if(it.bron==='spiegel'){ if(!res.goed) x.tr=Math.min(x.tr||3,2) }
  else if(x.tr===0){ x.tr = res.goed ? (res.zeker!==false?3:2) : 1 }      // instapvraag van een nieuw leerdoel
  else if(it.trede===1){ x.tr=2 }
  else if(it.trede===2){ if(res.goed&&rekenSteun()&&!x.t2r){ x.t2r=1 } else if(res.goed){ x.tr=3; x.frij=0; delete x.t2r } else { x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=1; x.frij=0 } } }
  else if(res.metHint){ x.rij=0; if(!res.goed){ x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=2; x.frij=0 } } }
  else { if(res.goed){ x.rij=(x.rij||0)+1; x.frij=0 } else { x.rij=0; x.frij=(x.frij||0)+1; if(x.frij>=2){ x.tr=2; x.frij=0 } } }
  // signaal 'snel klikken': 5 van de laatste 10 zelfstandige antwoorden binnen 3 seconden én fout = waarschijnlijk niet gelezen
  if(it.trede===3&&Q&&Q.t0&&!res.metHint){ const sec=(Date.now()-Q.t0)/1000; S.klik=(S.klik||[]).concat([sec<3&&!res.goed?1:0]).slice(-10);
    if(S.klik.length>=10&&S.klik.reduce((a,b)=>a+b,0)>=5&&S.klikSignaal!==vandaag()){ S.klikSignaal=vandaag(); S.klik=[]; event({t:'signaal',soort:'snel klikken',niveau:S.niv}) } }
  onderhoudBij(it,res,x);
  x.l=nu; x.u=nu; S.ld[it.ld]=x;
  // 3. foutenbank
  if(it.trede===3||it.bron==='spiegel') foutenbank(it,res.metHint&&res.goed?Object.assign({},res,{goed:false,zeker:res.zeker1}):res);
  // 4. tellers, recente resultaten (voor niveau omlaag), domeinstatus
  S.aantal=(S.aantal||0)+1; if(res.goed) S.goed=(S.goed||0)+1;
  if(it.niv===S.niv&&it.trede===3&&it.bron!=='spiegel'){ if(S.recNiv!==S.niv){S.rec=[];S.recNiv=S.niv} S.rec=S.rec.concat([res.goed?1:0]).slice(-24) }
  werkDomBij(it.niv,it.dom);
  // 5. log voor de Sheet
  if(!res.goed&&it.trede!==1) event({t:'fout',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:TREDE_LABEL[it.vorm]||it.vorm,trede:it.trede,
    gegeven:res.gegeven,juist:res.juist,zeker:res.zeker,fouttype:res.fouttype||(res.mis?'Misconceptie: '+res.mis:''),rekenmachine:!!it.rmGebruikt,misc:misTag(res.fb)});
  if(it.bron==='spiegel'&&Q&&Q.vorigeFout) event({t:'fout',eid:Q.vorigeFout+'-sp',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:'Spiegelvraag',trede:3,gegeven:res.gegeven,juist:res.juist,zeker:res.zeker,spiegelGoed:res.goed});
  badgesBijwerken();
  bewaar();
}
function werkDomBij(n,d){
  const k=domKey(n,d); const oud=S.dom[k]||{}; const b=domB(n,d);
  const nieuw=Object.assign({},oud,{b,n:(oud.n||0)+1,l:Date.now(),u:Date.now()});
  if(oud.herk&&b>=DREMPEL) nieuw.herk=false;
  nieuw.st=domStatus(n,d); S.dom[k]=nieuw;
}

// ---------- foutenbank ----------
// één item per leerdoel; komt terug in dezelfde sessie (na 6-10 vragen) en daarna na 1 en 3 dagen.
// opgelost na 2 keer achter elkaar zelfstandig goed (3 keer bij "Zeker én fout").
function foutenbank(it,res){
  const k=it.ld; const f=S.fb[k]; const nu=Date.now();
  if(it.bron==='herhaal'&&f&&!f.opgelost){
    const g=Object.assign({},f,{u:nu});
    if(res.goed){ g.rij=(g.rij||0)+1; if(g.rij>=g.nodig){ g.opgelost=true; g.opgelostOp=nu } else { g.dueN=1e12; g.dueT=nu+[1,1,3][g.rij]*864e5 } }
    else { g.rij=0; g.dueN=S.aantal+6; g.dueT=0; if(res.zeker!==false){ g.zf=true; g.nodig=3 } g.gegeven=res.gegeven; g.juist=res.juist; g.keer=(g.keer||1)+1 }
    g.geparkeerd=false; S.fb[k]=g; return;
  }
  // Frustratie-noodrem: is na hint en uitleg ook de spiegelvraag fout, dan komt dit leerdoel niet nog eens in deze
  // ronde terug. We parkeren het voor 2 dagen; de leerling krijgt eerst een opgave die hij al beheerst (succesItem).
  if(it.bron==='spiegel'&&!res.goed&&f&&!f.opgelost){ S.fb[k]=Object.assign({},f,{dueN:1e12,dueT:nu+NOODREM_DAGEN*864e5,geparkeerd:true,u:nu}); return }
  if(res.goed||it.bron==='spiegel') return;
  const zf=res.zeker!==false;
  const basis=f&&!f.opgelost?f:{keer:0,t0:nu};
  S.fb[k]=Object.assign({},basis,{ld:it.ld,niv:it.niv,dom:it.dom,sub:it.sub,vorm:it.vorm,gegeven:res.gegeven,juist:res.juist,zeker:res.zeker,
    zf:!!(basis.zf||zf), nodig:(basis.zf||zf)?3:2, rij:0, keer:(basis.keer||0)+1, dueN:S.aantal+6+Math.floor(Math.random()*5), dueT:0, opgelost:false, t:nu, u:nu});
}
const NOODREM_DAGEN = 2;
// Na de noodrem: een opgave uit een leerdoel dat de leerling al beheerst (liefst hetzelfde domein), zodat de ronde
// verdergaat met een succeservaring. Geen beheerst leerdoel? Dan een leerdoel van het niveau eronder. Anders null.
function succesItem(ctx,nietLd){
  const niv=ctx.niv||S.niv, dom=LD[nietLd]?LD[nietLd].dom:ctx.dom;
  const vrij=l=>l.id!==nietLd&&!(S.fb[l.id]&&!S.fb[l.id].opgelost);
  const kan=l=>vrij(l)&&ldS(l.id).b>=DREMPEL&&ldS(l.id).tr===3;
  const lijsten=[LDS.filter(l=>l.niv<=niv&&l.dom===dom&&kan(l)), LDS.filter(l=>l.niv<=niv&&kan(l)), LDS.filter(l=>l.niv===niv-1&&l.dom===dom&&vrij(l))];
  const kand=lijsten.find(x=>x.length); if(!kand) return null;
  kand.sort((a,b)=>ldS(b.id).b-ldS(a.id).b);
  const it=itemVoor(kand[Math.floor(Math.random()*Math.min(3,kand.length))].id); it.bron='succes'; return it;
}
const fbOpen = () => Object.entries(S.fb).filter(([k,f])=>!f.opgelost&&LD[k]);
const fbDue = () => fbOpen().filter(([k,f])=>(f.dueN<=S.aantal)||(f.dueT&&f.dueT<=Date.now()));

// ---------- welke vraag komt nu? ----------
// ctx: {modus:'slim'|'domein'|'sub'|'ld'|'fouten', niv, dom, sub, ld, recent:[ldIds]}
function volgende(ctx){
  const niv=ctx.niv||S.niv; const recent=ctx.recent||[];
  const inScope = id => { const l=LD[id]; if(!l) return false;
    if(ctx.modus==='fouten'||ctx.modus==='herhaal') return true;
    if(ctx.modus==='ld') return id===ctx.ld;
    if(l.niv!==niv && !(ctx.modus==='slim'&&l.niv<niv)) return false;
    if(ctx.dom&&l.dom!==ctx.dom) return false; if(ctx.sub&&l.sub!==ctx.sub) return false; return true };
  // 1. foutenbank (Zeker én fout eerst)
  const due=fbDue().filter(([k])=>inScope(k)).sort((a,b)=>(b[1].zf-a[1].zf)||(a[1].t-b[1].t));
  const kans = ctx.modus==='fouten'||ctx.modus==='herhaal'?1 : due.length&&due[0][1].zf?.6:.35;
  if(due.length&&Math.random()<kans) return maakItem(due[0][0],{trede:3,vorm:LD[due[0][0]].opties?'mc':(LD[due[0][0]].antw?'open':null),bron:'herhaal'});
  if(ctx.modus==='fouten'){ const open=fbOpen().sort((a,b)=>(b[1].zf-a[1].zf)||(a[1].t-b[1].t)); if(open.length) return maakItem(open[0][0],{trede:3,vorm:LD[open[0][0]].opties?'mc':(LD[open[0][0]].antw?'open':null),bron:'herhaal'}); return null }
  // 1b. herhaalmomenten (gespreide herhaling van beheerste leerdoelen)
  if(['slim','domein','herhaal'].includes(ctx.modus)){ const od=onderhoudDue().filter(([k])=>ctx.modus==='herhaal'||(LD[k].niv<=niv&&(!ctx.dom||LD[k].dom===ctx.dom)&&!recent.includes(k)));
    if(od.length&&(ctx.modus==='herhaal'||Math.random()<.3)) return maakItem(od[0][0],{trede:3,bron:'onderhoud'}); }
  if(ctx.modus==='herhaal') return null;
  if(ctx.modus==='ld') return itemVoor(ctx.ld);
  // 2. interleaving: na 3 keer hetzelfde leerdoel een verwarbaar leerdoel
  const laatste=recent.slice(-3);
  if(laatste.length===3&&laatste.every(x=>x===laatste[0])){
    const opties=(LD[laatste[0]].verwar||[]).filter(id=>LD[id]&&LD[id].niv<=niv);
    if(opties.length) return itemVoor(opties[Math.floor(Math.random()*opties.length)]);
  }
  // 2b. bewuste interleaving: elke 4e vraag een verwarbaar leerdoel van een net geoefend leerdoel,
  // zodat de leerling zelf de juiste aanpak moet kiezen (bijv. korting of terugrekenen)
  if(recent.length>=3&&recent.length%4===3){
    const opties=[...new Set(recent.slice(-3).flatMap(id=>(LD[id]&&LD[id].verwar)||[]))].filter(id=>LD[id]&&LD[id].niv<=niv&&(!ctx.dom||LD[id].dom===ctx.dom)&&!recent.slice(-2).includes(id));
    if(opties.length) return itemVoor(opties[Math.floor(Math.random()*opties.length)]);
  }
  // 3. domein kiezen (slim: zwakste domein krijgt voorrang) en daarbinnen het zwakste leerdoel
  let doms=ctx.dom?[ctx.dom]:DOMEINEN.map(d=>d.id);
  if(doms.length>1){
    const g=doms.map(d=>Math.max(5,105-domB(niv,d))+(recent.length&&LD[recent[recent.length-1]]?.dom===d?-20:0));
    let t=Math.random()*g.reduce((a,b)=>a+Math.max(1,b),0); let i=0; for(;i<g.length;i++){ t-=Math.max(1,g[i]); if(t<=0) break } doms=[doms[Math.min(i,doms.length-1)]];
  }
  let kand=LDS.filter(l=>l.niv===niv&&l.dom===doms[0]&&(!ctx.sub||l.sub===ctx.sub));
  // af en toe onderhoud van lagere niveaus; vaker (35%) in een domein waar de instaptoets een lager niveau aangaf, tot dat lagere niveau op 80% staat
  const prof=S.plaatsing&&S.plaatsing.profiel&&S.plaatsing.profiel[doms[0]]; const zwakDom=ctx.modus==='slim'&&prof&&prof<niv&&domB(prof,doms[0])<DREMPEL;
  if(ctx.modus==='slim'&&Math.random()<(zwakDom?.35:.12)){ const lager=LDS.filter(l=>l.niv<niv&&l.niv>=(zwakDom?prof:niv-2)&&l.dom===doms[0]); if(lager.length) kand=lager }
  if(!kand.length) kand=LDS.filter(l=>l.niv===niv);
  // beginstof groep 3 eerst: zolang die nog niet goed gaat, krijgt hij voorrang
  const score=l=>{ const x=ldS(l.id); return (100-x.b) + (l.begin&&x.b<80?35:0) + (x.tr===0?12:0) + Math.random()*25 - (recent.slice(-2).includes(l.id)?40:0) - (x.b>=95?30:0) };
  kand.sort((a,b)=>score(b)-score(a));
  return itemVoor(kand[0].id);
}
// Afwisselregel (standaardroutine vraagvormen): nooit meer dan twee keer achter elkaar meerkeuze als het leerdoel ook een andere vorm heeft.
function itemVoor(id){ const x=ldS(id), opt={trede:x.tr===0?3:x.tr,bron:x.tr===0?'nieuw':'oefen'};
  let it=maakItem(id,opt);
  // alle niveaus (groep 3 t/m vwo 6): bij een nieuw leerdoel eerst een korte leeropdracht (uitleg met voorbeeld), één keer per leerdoel
  if(x.tr===0&&!(S.lo&&S.lo[id])){ it.leeropdracht=true; S.lo=Object.assign({},S.lo,{[id]:1}) }
  const h=(typeof SES!=='undefined'&&SES&&SES.soort==='oefen')?(SES.vormen=SES.vormen||[]):null;
  if(h&&it.vorm==='mc'&&h.length>=2&&h.slice(-2).every(v=>v==='mc')){
    const ld=LD[id]; let vs=[...new Set(vormen(ld))].filter(v=>v!=='mc');
    if(typeof sjabloonFilter==='function'&&vs.length) vs=[...new Set(sjabloonFilter(ld,vs))];
    if(typeof invoerStap==='function'&&invoerStap(ld)==='tik') vs=vs.filter(v=>['koppel','volgorde','tik','twee'].concat(TIKVORMEN).includes(v));
    zoek: for(const vorm of shuffle(vs)) for(let k=0;k<5;k++){   // sommige opgaven kunnen een vorm niet (dan wordt het meerkeuze): andere seed proberen
      try{ const n=maakItem(id,Object.assign({},opt,{vorm})); if(n.vorm!=='mc'){ it=n; break zoek } }catch(e){} } }
  if(h){ h.push(it.vorm); if(h.length>10) h.shift() }
  return it }

// ---------- niveau omlaag ----------
// als op het huidige niveau 24 zelfstandige vragen gemaakt zijn en minder dan 40% goed is, gaat de leerling een niveau terug
// Eerder ingrijpen: na 10 zelfstandige vragen onder 40% komen bij de zwakste leerdoelen de uitgewerkte voorbeelden
// terug en krijgt de docent een signaal "vastgelopen" (één keer per niveau).
function checkVastgelopen(){
  if(!S.niv||S.recNiv!==S.niv||S.rec.length<10) return false;
  const laatste=S.rec.slice(-10); if(laatste.reduce((a,b)=>a+b,0)/10>=.4) return false;
  S.vast=S.vast||{}; if(S.vast[S.niv]) return false; S.vast=Object.assign({},S.vast,{[S.niv]:Date.now()});
  const zwak=LDS.filter(l=>l.niv===S.niv&&ldS(l.id).n>0&&l.stappen).sort((a,b)=>ldS(a.id).b-ldS(b.id).b).slice(0,4);
  zwak.forEach(l=>{ const x=ldS(l.id); if(x.tr===3) S.ld[l.id]=Object.assign({},x,{tr:2,frij:0,u:Date.now()}) });
  event({t:'signaal',soort:'vastgelopen',niveau:S.niv,leerdoelen:zwak.map(l=>l.id).join(' '),pGoed:Math.round(100*laatste.reduce((a,b)=>a+b,0)/10)});
  bewaar(); return true;
}
function checkNiveauOmlaag(){
  if(!S.niv||S.niv<=nivMin()||S.recNiv!==S.niv||S.rec.length<24) return false;
  const p=S.rec.reduce((a,b)=>a+b,0)/S.rec.length;
  if(p>=.4) return false;
  const van=S.niv; S.niv=van-1; S.rec=[]; S.recNiv=S.niv;
  event({t:'niveau',van,naar:S.niv,reden:'beheersing te laag'});
  bewaar(); return true;
}

// ---------- badges ----------
const BADGES = [
  {id:'start',e:'🚀',naam:'Gestart',uit:'Instaptoets gemaakt',test:()=>!!S.plaatsing},
  {id:'o100',e:'💯',naam:'100 opgaven',uit:'100 opgaven gemaakt',test:()=>S.aantal>=100},
  {id:'o500',e:'🏋️',naam:'500 opgaven',uit:'500 opgaven gemaakt',test:()=>S.aantal>=500},
  {id:'sab',e:'🕵️',naam:'Saboteur-jager',uit:'10 Saboteurs ontmaskerd',test:()=>(S.sabGoed||0)>=10},
  {id:'fb10',e:'🧹',naam:'Opruimer',uit:'10 fouten uit je foutenbank opgelost',test:()=>Object.values(S.fb).filter(f=>f.opgelost).length>=10},
  {id:'zilver4',e:'🎯',naam:'Klaar voor de check',uit:'Alle vier de domeinen op zilver',test:()=>S.niv&&DOMEINEN.every(d=>domB(S.niv,d.id)>=80)},
  {id:'dip1',e:'🎓',naam:'Eerste diploma',uit:'Een rekentoets gehaald',test:()=>Object.keys(S.diplomas).length>=1},
  {id:'2f',e:'🏅',naam:'Niveau 8 (2F-niveau)',uit:'Rekentoets van Niveau 8 gehaald',test:()=>!!S.diplomas[8]},
  {id:'3f',e:'🏆',naam:'Niveau 12 (3F-niveau)',uit:'Rekentoets van Niveau 12 gehaald',test:()=>!!S.diplomas[12]}
];
function badgesBijwerken(){ BADGES.forEach(b=>{ if(!S.badges.includes(b.id)&&b.test()){ S.badges=S.badges.concat([b.id]); setTimeout(()=>melding(`${b.e} Badge: ${b.naam}`),600) } }) }

// ---------- taalladder (alleen leerdoelen met kort:true en een lange versie ld.lang) ----------
// Korte contextopgaven in eenvoudige taal zijn een opstap. Na 3 keer zelfstandig goed krijgt de leerling dezelfde som
// met de gewone toetstekst (meer tekst, ook informatie die je niet nodig hebt). Zonder goede lange versie blijft de
// beheersing onder goud (hoogstens 90). Leerdoelen zonder kort:true (alle opgaven van Taal en Engels) merken hier niets van.
const LADDER_GOED = 3, LADDER_MAX_KORT = 90;
function taalladder(it){
  if(!it||it.trede!==3) return it; const ld=LD[it.ld]; if(!ld||!ld.kort||typeof ld.lang!=='function') return it;
  if((ldS(it.ld).g3||0)<LADDER_GOED) return it;
  try{ it.vraag=ld.lang(it.v); it.lang=true }catch(e){}
  return it;
}
function taalladderBij(ld,it,res,x){
  if(!ld||!ld.kort||typeof ld.lang!=='function') return;
  if(it.lang&&res.goed&&it.trede===3&&!res.metHint) x.lg=(x.lg||0)+1;
  if(!x.lg&&x.b>LADDER_MAX_KORT) x.b=LADDER_MAX_KORT;
}
{ const _volgende=volgende; volgende=function(ctx){ return taalladder(_volgende(ctx)) } }

// ===== Voortgangsgrafieken (huisstijlkleuren): ringen, donuts en het onderdelenwiel =====
function boog(cx,cy,r,a0,a1){ // a in graden, 0 = boven, met de klok mee
  const p=a=>[cx+r*Math.sin(a*Math.PI/180), cy-r*Math.cos(a*Math.PI/180)];
  const [x0,y0]=p(a0),[x1,y1]=p(a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}
// concentrische ringen (totaaloverzicht): vals [{b,k,label}]
function ringenSvg(vals,midden){
  const S0=230,c=S0/2; let o='';
  vals.forEach((v,i)=>{ const r=c-14-i*19;
    o+=`<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--ring)" stroke-width="13"/>`;
    if(v.b>0) o+=`<path d="${boog(c,c,r,0,Math.min(359.9,3.6*v.b))}" fill="none" stroke="${v.k}" stroke-width="13" stroke-linecap="round"/>`;
  });
  o+=`<text x="${c}" y="${c+4}" text-anchor="middle" class="ringgetal">${esc(midden)}</text>`;
  return `<svg class="ringen" viewBox="0 0 ${S0} ${S0}" role="img" aria-label="Totaaloverzicht">${o}</svg>`;
}
function donutSvg(b,k,klein=false){
  const S0=klein?90:130,c=S0/2,r=c-12,sw=klein?11:15;
  return `<svg class="donut" viewBox="0 0 ${S0} ${S0}" role="img" aria-label="${b}%"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--ring)" stroke-width="${sw}"/>${b>0?`<path d="${boog(c,c,r,0,Math.min(359.9,3.6*b))}" fill="none" stroke="${k}" stroke-width="${sw}" stroke-linecap="round"/>`:''}<text x="${c}" y="${c+(klein?6:8)}" text-anchor="middle" class="donutgetal" style="font-size:${klein?19:26}px">${b}%</text></svg>`;
}
// onderdelenwiel: taartpunten = onderdelen, ringen = niveau 1 (binnen) t/m 12 (buiten)
function wielSvg(dom,huidig){
  const subs=SUBDOMEINEN[dom]; const k=DOM[dom].k; const m=subs.length; const W=520,c=W/2, r0=48, dr=Math.floor(196/NIVEAUS.length), gap=3;
  let o='';
  subs.forEach((s,i)=>{
    const a0=i*360/m+gap/2, a1=(i+1)*360/m-gap/2;
    for(let n=1;n<=NIVEAUS.length;n++){
      const ri=r0+(n-1)*dr, ro=ri+dr-2; const b=subB(n,dom,s.id);
      const p=a=>[c+Math.sin(a*Math.PI/180),-Math.cos(a*Math.PI/180)];
      const [sx,sy]=p(a0),[ex,ey]=p(a1); const gr=a1-a0>180?1:0;
      const d=`M${(c+ (sx-c)*ri).toFixed(1)} ${(c+sy*ri).toFixed(1)} A${ri} ${ri} 0 ${gr} 1 ${(c+(ex-c)*ri).toFixed(1)} ${(c+ey*ri).toFixed(1)} L${(c+(ex-c)*ro).toFixed(1)} ${(c+ey*ro).toFixed(1)} A${ro} ${ro} 0 ${gr} 0 ${(c+(sx-c)*ro).toFixed(1)} ${(c+sy*ro).toFixed(1)} Z`;
      const op = b===null?0: b>=DREMPEL?1: b>=50?.62: b>0?.32:.1;
      const fill = b===null?'var(--ring-leeg)':k;
      o+=`<path d="${d}" fill="${fill}" fill-opacity="${b===null?1:Math.max(op,.1)}" stroke="${n===huidig?'var(--ink)':'none'}" stroke-width="${n===huidig?1.5:0}" class="wielcel" data-sub="${s.id}" data-n="${n}" onclick="go('domein',{dom:'${dom}',niv:${n},sub:'${s.id}'})"><title>${esc(s.naam)} · Niveau ${n}${b===null?' (geen opgaven)':': '+b+'%'}</title></path>`;
    }
    const am=(a0+a1)/2, rl=r0+NIVEAUS.length*dr+18, lx=c+rl*Math.sin(am*Math.PI/180), ly=c-rl*Math.cos(am*Math.PI/180);
    const anchor=Math.abs(lx-c)<20?'middle':lx>c?'start':'end';
    o+=`<text x="${lx.toFixed(1)}" y="${(ly+5).toFixed(1)}" text-anchor="${anchor}" class="wiellabel">${esc(s.naam)}</text>`;
  });
  o+=`<circle cx="${c}" cy="${c}" r="${r0-6}" fill="var(--kaart)" stroke="var(--lijn)"/><text x="${c}" y="${c-4}" text-anchor="middle" class="wielmidden">Niveau</text><text x="${c}" y="${c+22}" text-anchor="middle" class="wielmidden groot">${huidig||'–'}</text>`;
  return `<svg class="wiel" viewBox="-130 -10 ${W+260} ${W+20}" role="img" aria-label="Voortgang per onderdeel en niveau">${o}</svg>`;
}

// ===== Hulpmiddelen voor de vragenbanken =====
// Contexten voor 10-16 jaar: sport, gamen, bijbaan, festival, OV, koken, reizen, social media, school.
const CTX = {
  product:[['hoodie',[30,40,45,50,60,80]],['paar sneakers',[60,80,90,100,120,150]],['game',[20,30,40,50,60,70]],['koptelefoon',[40,50,80,100,120,150]],['voetbalshirt',[40,60,70,80,90]],['skateboard',[50,60,80,90,100,120]],['spijkerbroek',[40,50,60,70,80]],['rugzak',[25,30,40,50,60]],['racket',[30,40,50,60,80]],['fiets',[250,300,400,450,500,600]]],
  eten:[['pizza',8],['portie friet',3],['smoothie',4],['wrap',5],['bak sushi',10]],
  sport:['voetbal','hockey','basketbal','volleybal','tennis','zwemmen','turnen','handbal'],
  stad:[['Amsterdam','Utrecht'],['Rotterdam','Den Haag'],['Groningen','Assen'],['Haarlem','Leiden'],['Zwolle','Deventer']],
  vak:['wiskunde','Engels','geschiedenis','biologie','aardrijkskunde','Nederlands']
};
const prodPrijs = r => { const p=r.pick(CTX.product); return [p[0],r.pick(p[1])] };
const st = (tekst,waarde,eenheid) => [tekst,waarde,eenheid];       // stap in een uitwerking
const ggd = (a,b) => b?ggd(b,a%b):Math.abs(a);
const breuk = (t,n) => `<span class="breuk"><sup>${t}</sup><sub>${n}</sub></span>`;
const tijdStr = m => { m=((m%1440)+1440)%1440; return Math.floor(m/60)+':'+String(m%60).padStart(2,'0') };
const m2 = 'm²', cm2 = 'cm²', cm3='cm³', m3='m³', dm3='dm³', km2='km²';
// kommagetal → breuk (voor antwoorden die als breuk getoond worden)
function fr(x){ const neg=x<0; x=Math.abs(x); for(let n=1;n<=144;n++){ const t=Math.round(x*n); if(Math.abs(t/n-x)<1e-9){ const g=ggd(t,n)||1; return (neg?'−':'')+(n/g===1?String(t/g):`${t/g}/${n/g}`) } } return nl(x) }

// ===== Niveau 1 · 1F · ongeveer groep 7 =====
// ---------- Getallen ----------
L({id:'G1.afronden',niv:5,dom:'G',sub:'getalbegrip',naam:'Afronden op tientallen, honderdtallen en duizendtallen',
  uitleg:'Kijk naar het cijfer rechts van de plek waarop je afrondt. Is dat 5 of meer, dan rond je naar boven af. Is het 4 of minder, dan naar beneden.',
  gen(r){ const op=r.pick([10,100,1000]); let x; do{ x=r.int(1200,98000) }while(x%op===0||Math.floor(x/(op/10))%10===0&&op>10&&r.ja(.5)); return {x,op,ctx:r.pick([['Bij een concert waren','bezoekers'],['Een filmpje op social media heeft','views'],['Een stadion heeft','stoelen'],['Bij de marathon liepen','lopers mee'],['Een game heeft al','downloads']])} },
  vraag:v=>`${v.ctx[0]} ${nl(v.x)} ${v.ctx[1]}. Rond dit getal af op ${({10:'tientallen',100:'honderdtallen',1000:'duizendtallen'})[v.op]}.`,
  antw:v=>Math.round(v.x/v.op)*v.op,
  stappen:v=>{ const d=Math.floor(v.x/(v.op/10))%10; return [st(`Het cijfer rechts van de ${({10:'tientallen',100:'honderdtallen',1000:'duizendtallen'})[v.op]} is ${d}.`,d),st(d>=5?`${d} is 5 of meer, dus naar boven afronden.`:`${d} is minder dan 5, dus naar beneden afronden.`),st(`Afgerond: ${nl(Math.round(v.x/v.op)*v.op)}`,Math.round(v.x/v.op)*v.op)] },
  fouten:v=>[[Math.floor(v.x/v.op)*v.op,'Je hebt de cijfers alleen weggestreept. Kijk naar het cijfer erachter: bij 5 of meer rond je naar boven af.'],[Math.ceil(v.x/v.op)*v.op,'Bij een cijfer onder de 5 rond je naar beneden af.'],[Math.round(v.x/(v.op===1000?100:v.op*10))*(v.op===1000?100:v.op*10),'Let op op welke plek je moet afronden.'],[Math.round(v.x/v.op),'Je schreef alleen het aantal '+({10:'tientallen',100:'honderdtallen',1000:'duizendtallen'})[v.op]+' op. Zet de nullen erachter: het getal blijft ongeveer even groot.']],
  anders:v=>({tekst:`Zet het getal op een getallenlijn tussen de twee mogelijke uitkomsten. Welke ligt het dichtst bij?`,svg:FIG.lijn(Math.floor(v.x/v.op)*v.op,Math.floor(v.x/v.op)*v.op+v.op,v.op/10,[{x:v.x,label:nl(v.x)}],5)}),
  waarom:{vraag:'Waarom kijk je naar het cijfer rechts van de plek waarop je afrondt?',opties:['Dat cijfer bepaalt of je dichter bij het hogere of het lagere getal zit.','Omdat je altijd het laatste cijfer weghaalt.','Omdat je daar 1 bij moet optellen.']}
});
L({id:'G1.nullen',niv:5,dom:'G',sub:'bewerkingen',naam:'Vermenigvuldigen met nullen',verwar:['G1.cijferen'],
  uitleg:'Reken eerst zonder de nullen. Tel daarna alle nullen van beide getallen bij elkaar en zet ze achter je uitkomst.',
  gen(r){ const a=r.int(2,9),b=r.int(2,9),i=r.int(1,2),j=r.int(1,3-i); return {a,b,i,j,A:a*10**i,B:b*10**j,c:r.pick([['Een stadion heeft','vakken met elk','stoelen. Hoeveel stoelen zijn er in totaal?'],['Een school bestelt','dozen met elk','schriften. Hoeveel schriften zijn dat?'],['Een fabriek maakt','dozen met elk','potloden. Hoeveel potloden zijn dat?']])} },
  vraag:v=>`${v.c[0]} ${nl(v.A)} ${v.c[1]} ${nl(v.B)} ${v.c[2]}`,
  antw:v=>v.A*v.B,
  stappen:v=>[st(`Zonder nullen: ${v.a} × ${v.b} = ${v.a*v.b}`,v.a*v.b),st(`Aantal nullen: ${v.i} + ${v.j} = ${v.i+v.j}`,v.i+v.j),st(`${v.a*v.b} met ${v.i+v.j} nullen erachter: ${nl(v.A*v.B)}`,v.A*v.B)],
  fouten:v=>[[v.a*v.b*10**(v.i+v.j-1),'Je bent een nul vergeten. Tel de nullen van beide getallen.'],[v.a*v.b*10**(v.i+v.j+1),'Je hebt een nul te veel. Tel nog eens hoeveel nullen er in beide getallen staan.'],[v.A+v.B,'Je hebt opgeteld in plaats van vermenigvuldigd.']],
  anders:v=>`Splits de getallen: ${nl(v.A)} = ${v.a} × ${nl(10**v.i)} en ${nl(v.B)} = ${v.b} × ${nl(10**v.j)}. Dan is het ${v.a} × ${v.b} × ${nl(10**v.i)} × ${nl(10**v.j)} = ${v.a*v.b} × ${nl(10**(v.i+v.j))}.`,
  waarom:{vraag:'Waarom mag je de nullen eerst weglaten?',opties:['Omdat elke nul "keer 10" betekent; die zet je er aan het eind weer bij.','Omdat nullen niets waard zijn.','Omdat je met nullen altijd 0 krijgt.']},
  volgorde:true
});
function kolomfout(a,b){ const s=String(a),t=String(b).padStart(s.length,'0'); let o=''; for(let i=0;i<s.length;i++) o+=Math.abs(+s[i]-+t[i]); return +o }
// Saboteur: alleen de eenheden lenen, zodat er precies één denkfout in de uitwerking zit
function enkelLenen(v){ let {a,c}=v; if(Math.floor(c/10)%10>=8) c-=30; const tc=Math.floor(c/10)%10; if(Math.floor(a/10)%10-1<tc) a=Math.floor(a/100)*100+(tc+1)*10+a%10; return Object.assign({},v,{a,c}) }
L({id:'G1.cijferen',niv:5,dom:'G',sub:'bewerkingen',naam:'Aftrekken met lenen',verwar:['G1.nullen'],
  uitleg:'Bij aftrekken met lenen: kan het niet in een kolom, leen dan 1 van de kolom links ervan (10 erbij). Je kunt ook rijgen: eerst de honderdtallen eraf, dan de tientallen, dan de eenheden.',
  gen(r){ let a,c; do{ a=r.int(121,480); c=r.int(36,98) }while(a%10>=c%10||a-c<20); const [p]=prodPrijs(r); return {a,c,p,n:r.naam()} },
  vraag:v=>`${v.n} heeft € ${v.a} gespaard en koopt een ${v.p} van € ${v.c}. Hoeveel euro houdt ${v.n} over?`,
  antw:v=>v.a-v.c, eenheid:'€',
  stappen:v=>{ const t=Math.floor(v.c/10)*10,e=v.c%10; return [st(`${v.a} − ${t} = ${v.a-t}`,v.a-t),st(`${v.a-t} − ${e} = ${v.a-v.c}`,v.a-v.c),st(`Controle: ${v.a-v.c} + ${v.c} = ${v.a}`)] },
  fouten:v=>[[kolomfout(v.a,v.c),'Je hebt per kolom het kleinste van het grootste afgetrokken. Bij aftrekken moet je dan lenen.'],[v.a+v.c,'Je hebt opgeteld. Na het kopen heb je minder over.'],[v.a-v.c+10,'Bij lenen ben je vergeten dat de tientallen 1 minder worden.']],
  anders:v=>({tekst:`Spring op de getallenlijn terug: eerst ${Math.floor(v.c/10)*10} terug, daarna nog ${v.c%10}.`,svg:FIG.lijn(Math.floor((v.a-v.c)/10)*10,Math.ceil(v.a/10)*10,10,[{x:v.a,label:String(v.a)},{x:v.a-Math.floor(v.c/10)*10,label:String(v.a-Math.floor(v.c/10)*10),k:'b'},{x:v.a-v.c,label:String(v.a-v.c)}])}),
  sab:v=>{ v=enkelLenen(v); const t=Math.floor(v.c/10)*10,e=v.c%10,kf=kolomfout(v.a,v.c); return {intro:`${v.n} heeft € ${v.a} en koopt iets van € ${v.c}. Ravi rekent onder elkaar uit wat er overblijft.`,
    stappen:[`Eenheden: ${v.a%10} − ${e} kan niet, dus ${e} − ${v.a%10} = ${e-v.a%10}.`,`Tientallen: ${Math.floor(v.a/10)%10} en ${Math.floor(v.c/10)%10} → verschil ${Math.abs(Math.floor(v.a/10)%10-Math.floor(v.c/10)%10)}.`,`Honderdtallen: ${Math.floor(v.a/100)} blijft ${Math.floor(v.a/100)}.`,`Antwoord: € ${kf}.`],
    fout:0,juist:v.a-v.c,eenheid:'€',vraag:'Hoeveel houdt ' + v.n + ' echt over?',uitleg:`Ravi draait de som om bij de eenheden. Je mag niet ${e} − ${v.a%10} doen: je moet lenen.`,
    goed:[`${v.a} − ${t} = ${v.a-t}`,`${v.a-t} − ${e} = ${v.a-v.c}`]} }
});
L({id:'G1.breukvan',niv:5,dom:'G',sub:'breuken',naam:'Breuk van een hoeveelheid',verwar:['V1.procent'],
  uitleg:'Een breuk van een hoeveelheid: deel eerst door de noemer (onder de streep), dan heb je 1 deel. Vermenigvuldig daarna met de teller (boven de streep).',
  gen(r){ const n=r.pick([3,4,5,6,8,10]); let t; do{ t=r.int(2,n-1) }while(ggd(t,n)>1); const k=r.int(2,9); const c=r.pick([['Van de','leerlingen in de klas sport','deel bij een club. Hoeveel leerlingen zijn dat?'],['Een zak bevat','snoepjes. Je eet','deel op. Hoeveel snoepjes zijn dat?'],['Een playlist duurt','minuten. Je hebt','deel geluisterd. Hoeveel minuten is dat?']]); return {n,t,k,tot:n*k,c} },
  vraag:v=>`${v.c[0]} ${v.tot} ${v.c[1]} ${breuk(v.t,v.n)} ${v.c[2]}`,
  fig:v=>FIG.strook(0,v.n,`${v.tot} verdeeld in ${v.n} gelijke stukken`),
  antw:v=>v.k*v.t,
  stappen:v=>[st(`${v.tot} : ${v.n} = ${v.k} (dat is 1 deel)`,v.k),st(`${v.t} delen: ${v.t} × ${v.k} = ${v.t*v.k}`,v.t*v.k)],
  fouten:v=>[[v.k,`Je hebt 1 deel uitgerekend (${breuk(1,v.n)}). Het zijn er ${v.t}.`],[v.tot%v.t===0?v.tot/v.t*v.n:v.tot-v.t,'Je deelt door de teller. Deel eerst door de noemer: zo groot is 1 deel.'],[v.tot-v.t,'Je hebt de teller afgetrokken. Een breuk is een deel van het geheel.']],
  anders:v=>({tekst:`Teken een strook van ${v.tot} en verdeel hem in ${v.n} gelijke stukken van ${v.k}. Kleur er ${v.t}.`,svg:FIG.strook(v.t,v.n,`${v.t} van de ${v.n} stukken = ${v.t} × ${v.k} = ${v.t*v.k}`)}),
  waarom:{vraag:'Waarom deel je eerst door de noemer?',opties:['De noemer zegt in hoeveel gelijke delen je het geheel verdeelt.','De noemer is altijd het grootste getal.','Omdat je bij breuken altijd eerst deelt door het onderste getal en daarna optelt.']},
  sab:v=>({intro:`Van ${v.tot} snoepjes is ${breuk(v.t,v.n)} rood. Lisa rekent uit hoeveel rode snoepjes er zijn.`,
    stappen:[`${breuk(v.t,v.n)} betekent: ${v.t} van de ${v.n} gelijke delen.`,`Eén deel: ${v.tot} : ${v.t} = ${nl(v.tot/v.t,2)}`,`${v.t} delen: ${v.t} × ${nl(v.tot/v.t,2)} = ${nl(v.tot,2)}`,`Antwoord: ${v.tot} rode snoepjes.`],
    fout:1,juist:v.k*v.t,eenheid:'',vraag:'Hoeveel rode snoepjes zijn er echt?',uitleg:`Eén deel krijg je door te delen door de noemer (${v.n}), niet door de teller. Dan klopt het antwoord ook: het moet minder zijn dan het geheel.`,
    goed:[`1 deel: ${v.tot} : ${v.n} = ${v.k}`,`${v.t} delen: ${v.t} × ${v.k} = ${v.t*v.k}`]})
});
// ---------- Verhoudingen ----------
L({id:'V1.vtabel',niv:5,dom:'V',sub:'vtabel',naam:'Verhoudingstabel: prijs per aantal',verwar:['V1.verdelen'],
  uitleg:'In een verhoudingstabel doe je boven en onder hetzelfde. Handig is om eerst terug te rekenen naar 1 stuk.',
  gen(r){ const a=r.pick([2,3,4,5]),p=r.int(3,12); let b; do{ b=r.pick([6,7,8,9,10,12,15]) }while(b===a); const d=r.pick([['bioscoopkaartjes','kaartjes'],['tickets voor het zwembad','tickets'],['pizza\'s','pizza\'s'],['T-shirts voor het sportteam','T-shirts']]); return {a,p,b,d} },
  vraag:v=>`${v.a} ${v.d[0]} kosten samen ${eur(v.a*v.p)}. Hoeveel kosten ${v.b} ${v.d[1]}?`,
  antw:v=>v.b*v.p, eenheid:'€',
  stappen:v=>[st(`${v.a} ${v.d[1]} kosten € ${v.a*v.p}`,v.a*v.p),st(`1 stuk: ${v.a*v.p} : ${v.a} = € ${v.p}`,v.p),st(`${v.b} stuks: ${v.b} × ${v.p} = € ${v.b*v.p}`,v.b*v.p)],
  tabel:v=>({kop:['Aantal','Prijs (€)'],rijen:[[v.a,v.a*v.p],[1,v.p],[v.b,v.b*v.p]],leeg:[[1,1],[2,1]]}),
  fouten:v=>[[v.a*v.p+(v.b-v.a),'Je telde het verschil in aantal op bij de prijs. In een verhoudingstabel vermenigvuldig of deel je.'],[v.a*v.p*v.b,'Je vermenigvuldigde de totaalprijs met het aantal. Reken eerst uit wat 1 stuk kost.'],[v.p,'Dat is de prijs van 1 stuk.']],
  anders:v=>({tekst:'Zet het in een verhoudingstabel. Ga via 1 stuk naar het aantal dat je zoekt.',tabel:{kop:['Aantal','Prijs (€)'],rijen:[[v.a,v.a*v.p],[1,v.p],[v.b,v.b*v.p]]}}),
  waarom:{vraag:'Waarom reken je eerst uit wat 1 stuk kost?',opties:['Vanuit 1 stuk kun je makkelijk naar elk ander aantal.','Omdat 1 altijd het goedkoopst is.','Omdat je dan het antwoord al hebt.']}
});
L({id:'V1.procent',niv:5,dom:'V',sub:'procent',naam:'Makkelijke procenten: 50%, 25% en 10%',verwar:['G1.breukvan'],
  uitleg:'50% is de helft, 25% is een kwart en 10% is een tiende. Deel dus door 2, door 4 of door 10.',
  gen(r){ const p=r.pick([10,25,50]); const [d,pr]=prodPrijs(r); let x=pr; if(p===25&&x%4) x=x-x%4+4; return {p,d,x,vraagNaar:r.pick(['korting','nieuw'])} },
  vraag:v=>v.vraagNaar==='korting'?`Een ${v.d} kost ${eur(v.x)}. In de sale krijg je ${v.p}% korting. Hoeveel euro korting krijg je?`:`Een ${v.d} kost ${eur(v.x)}. In de sale krijg je ${v.p}% korting. Wat betaal je nog?`,
  antw:v=>v.vraagNaar==='korting'?v.x*v.p/100:v.x-v.x*v.p/100, eenheid:'€',
  stappen:v=>{ const del=100/v.p, k=v.x/del; const s=[st(`${v.p}% = 1/${del} deel, dus ${v.x} : ${del} = € ${nl(k)}`,k)]; if(v.vraagNaar==='nieuw') s.push(st(`Nieuwe prijs: ${v.x} − ${nl(k)} = € ${nl(v.x-k)}`,v.x-k)); return s },
  fouten:v=>{ const k=v.x*v.p/100; return [[v.p,'Procent is geen bedrag in euro. Reken uit hoeveel '+v.p+'% van de prijs is.'],[v.vraagNaar==='korting'?v.x-k:k,v.vraagNaar==='korting'?'Dat is de nieuwe prijs. De vraag is hoeveel korting je krijgt.':'Dat is de korting. De vraag is wat je nog betaalt.'],[v.x-v.p,'Je trok '+v.p+' euro af. Procent is een deel van de prijs.']] },
  anders:v=>({tekst:`Teken de prijs als een balk van 100%. ${v.p}% is ${({10:'een tiende',25:'een kwart',50:'de helft'})[v.p]} van de balk.`,svg:FIG.balk([{w:v.p,label:`${v.p}% = ${eur(v.x*v.p/100)}`,k:'a'},{w:100-v.p,label:`${100-v.p}%`,k:'zacht'}],`100% = ${eur(v.x)}`)})
});
L({id:'V1.verdelen',niv:5,dom:'V',sub:'vtabel',naam:'Eerlijk verdelen in een verhouding',verwar:['V1.vtabel'],
  uitleg:'Bij verdelen in een verhouding tel je eerst de delen bij elkaar op. Dan weet je hoe groot 1 deel is.',
  gen(r){ let a,b; do{ a=r.int(1,4); b=r.int(1,5) }while(a===b||ggd(a,b)>1); const k=r.pick([5,6,8,10,12,15,20]); const [n1,n2]=r.naam2(); return {a,b,k,n1,n2,tot:(a+b)*k,c:r.pick(['met auto\'s wassen','met oppassen','met de flessenactie','met een kraam op de vrijmarkt'])} },
  vraag:v=>`${v.n1} en ${v.n2} verdienen samen ${eur(v.tot)} ${v.c}. ${v.n1} werkte ${v.a} uur en ${v.n2} ${v.b} uur. Ze verdelen het geld in de verhouding ${v.a} : ${v.b}. Hoeveel krijgt ${v.n2}?`,
  antw:v=>v.b*v.k, eenheid:'€',
  stappen:v=>[st(`Samen ${v.a} + ${v.b} = ${v.a+v.b} delen`,v.a+v.b),st(`1 deel = ${v.tot} : ${v.a+v.b} = € ${v.k}`,v.k),st(`${v.n2}: ${v.b} × ${v.k} = € ${v.b*v.k}`,v.b*v.k)],
  fouten:v=>[[v.tot/2,'Eerlijk delen betekent hier niet: allebei de helft. Wie langer werkt, krijgt meer.'],[v.a*v.k,`Dat is het deel van ${v.n1}.`],[v.k,'Dat is 1 deel. '+v.n2+' krijgt er '+v.b+'.']],
  anders:v=>({tekst:`Teken een strook met ${v.a+v.b} gelijke vakjes: ${v.a} voor ${v.n1} en ${v.b} voor ${v.n2}. Elk vakje is ${eur(v.k)}.`,svg:FIG.balk(Array.from({length:v.a+v.b},(_,i)=>({w:1,label:'€'+v.k,k:i<v.a?'a':'b'})),`${eur(v.tot)}`)})
});
// ---------- Meten en meetkunde ----------
const EENH1=[['km','m',1000,'Een wandelroute is','lang'],['m','cm',100,'Een springtouw is','lang'],['cm','mm',10,'Een gum is','lang'],['kg','g',1000,'Een zak meel weegt',''],['l','ml',1000,'Een fles water bevat','']];
L({id:'M1.eenheden',niv:5,dom:'M',sub:'eenheden',naam:'Lengte, gewicht en inhoud omrekenen',
  uitleg:'Van een grote naar een kleine eenheid: het getal wordt groter (vermenigvuldigen). Van klein naar groot: het getal wordt kleiner (delen). 1 km = 1000 m, 1 m = 100 cm, 1 cm = 10 mm, 1 kg = 1000 g, 1 l = 1000 ml.',
  gen(r){ const e=r.pick(EENH1); const naarKlein=r.ja(.6); const x=naarKlein?r.int(2,9):r.int(2,9)*e[2]; return {e,naarKlein,x} },
  vraag:v=>v.naarKlein?`${[v.e[3],v.x,v.e[0],v.e[4]].filter(Boolean).join(' ')}. Hoeveel ${v.e[1]} is dat?`:`${[v.e[3],nl(v.x),v.e[1],v.e[4]].filter(Boolean).join(' ')}. Hoeveel ${v.e[0]} is dat?`,
  antw:v=>v.naarKlein?v.x*v.e[2]:v.x/v.e[2], eenheid:v=>v.naarKlein?v.e[1]:v.e[0],
  stappen:v=>[st(`1 ${v.e[0]} = ${nl(v.e[2])} ${v.e[1]}`,v.e[2]),st(v.naarKlein?`Naar een kleinere eenheid: keer ${nl(v.e[2])}`:`Naar een grotere eenheid: delen door ${nl(v.e[2])}`),st(v.naarKlein?`${v.x} × ${nl(v.e[2])} = ${nl(v.x*v.e[2])}`:`${nl(v.x)} : ${nl(v.e[2])} = ${nl(v.x/v.e[2])}`,v.naarKlein?v.x*v.e[2]:v.x/v.e[2])],
  fouten:v=>v.naarKlein?[[v.x*v.e[2]/10,'Kijk nog eens hoeveel '+v.e[1]+' er in 1 '+v.e[0]+' gaan.'],[v.x*v.e[2]*10,'Kijk nog eens hoeveel '+v.e[1]+' er in 1 '+v.e[0]+' gaan.'],[v.x/v.e[2],'Je deelde, maar naar een kleinere eenheid wordt het getal groter.']]:[[v.x*v.e[2],'Naar een grotere eenheid wordt het getal kleiner: delen.'],[v.x/v.e[2]*10,'Kijk nog eens hoeveel '+v.e[1]+' er in 1 '+v.e[0]+' gaan.'],[v.x/v.e[2]/10,'Kijk nog eens hoeveel '+v.e[1]+' er in 1 '+v.e[0]+' gaan.']],
  anders:v=>`Denk aan iets wat je kent: een liniaal van 30 cm is 300 mm. Een klein eenheidje past er vaak in een groot eenheidje. Daarom wordt het getal groter als je naar de kleine eenheid gaat.`,
  koppel:(v,r)=>({vraag:'Koppel de maten die even groot zijn.',paren:r.shuffle([['1 km','1000 m'],['1 m','100 cm'],['1 cm','10 mm'],['1 kg','1000 g'],['1 l','1000 ml'],['½ km','500 m'],['1 dm','10 cm']]).slice(0,4)})
});
L({id:'M1.tijd',niv:5,dom:'M',sub:'tijd',naam:'Tijdsduur berekenen',
  uitleg:'Een uur heeft 60 minuten, niet 100. Reken een tijdsduur uit door in stappen naar hele uren te springen.',
  gen(r){ const s=r.int(8,19)*60+r.pick([15,20,25,35,40,45,50]); const d=r.int(50,170); return {s,e:s+d,d,...(([c,c2])=>({c,c2}))(r.pick([['De film begint om','is afgelopen om'],['De training begint om','is klaar om'],['De bus vertrekt om','komt aan om'],['Het concert begint om','eindigt om'],['De wedstrijd begint om','is afgelopen om']]))} }, // begin- en eindzin horen bij elkaar
  vraag:v=>`${v.c} ${tijdStr(v.s)} en ${v.c2} ${tijdStr(v.e)}. Hoeveel minuten duurt het?`,
  antw:v=>v.d, eenheid:'min',
  stappen:v=>{ const h1=Math.ceil(v.s/60)*60, a=h1-v.s, b=Math.floor(v.e/60)*60-h1, c=v.e-Math.floor(v.e/60)*60; return [st(`Van ${tijdStr(v.s)} naar ${tijdStr(h1)}: ${a} minuten`,a),st(`Van ${tijdStr(h1)} naar ${tijdStr(Math.floor(v.e/60)*60)}: ${b} minuten`,b),st(`Van ${tijdStr(Math.floor(v.e/60)*60)} naar ${tijdStr(v.e)}: ${c} minuten`,c),st(`Samen: ${a} + ${b} + ${c} = ${v.d} minuten`,v.d)] },
  fouten:v=>{ const dec=(Math.floor(v.e/60)*100+v.e%60)-(Math.floor(v.s/60)*100+v.s%60); return [[dec,'Je rekende alsof een uur 100 minuten heeft. Een uur heeft 60 minuten.'],[v.d-60,'Tel de hele uren goed: elk heel uur is 60 minuten.'],[v.d+60,'Tel de hele uren goed: elk heel uur is 60 minuten.']] },
  anders:v=>({tekst:'Spring op de tijdlijn naar het volgende hele uur, dan per uur, dan het laatste stukje.',svg:FIG.lijn(Math.floor(v.s/60)*60,Math.ceil(v.e/60)*60,15,[{x:v.s,label:tijdStr(v.s)},{x:v.e,label:tijdStr(v.e)}],100)}),
  volgorde:true
});
L({id:'M1.rechthoek',niv:5,dom:'M',sub:'oppervlak',naam:'Omtrek en oppervlakte van een rechthoek',
  uitleg:'Omtrek: de lengte van de rand, dus alle zijden bij elkaar (in m). Oppervlakte: hoeveel vierkantjes erin passen, lengte × breedte (in m²).',
  gen(r){ const l=r.int(5,20),b=r.int(3,l-1); return {l,b,wat:r.pick(['omtrek','opp']),c:r.pick(['Een schoolplein','Een moestuin','Een speelveld','Een terras','Een zwembad'])} },
  vraag:v=>`${v.c} is een rechthoek van ${v.l} m lang en ${v.b} m breed. ${v.wat==='omtrek'?'Er komt een hek omheen. Hoe lang is de omtrek?':'Hoe groot is de oppervlakte?'} Kies ook de goede eenheid.`,
  fig:v=>FIG.rechthoek(v.l,v.b,v.l+' m',v.b+' m'),
  antw:v=>v.wat==='omtrek'?2*(v.l+v.b):v.l*v.b, eenheid:v=>v.wat==='omtrek'?'m':m2, eenheden:['m',m2,m3],
  stappen:v=>v.wat==='omtrek'?[st(`Twee lange zijden: 2 × ${v.l} = ${2*v.l}`,2*v.l),st(`Twee korte zijden: 2 × ${v.b} = ${2*v.b}`,2*v.b),st(`Omtrek: ${2*v.l} + ${2*v.b} = ${2*(v.l+v.b)} m`,2*(v.l+v.b))]:[st(`Oppervlakte = lengte × breedte`),st(`${v.l} × ${v.b} = ${v.l*v.b} m²`,v.l*v.b)],
  fouten:v=>v.wat==='omtrek'?[[v.l*v.b,'Dat is de oppervlakte. De omtrek is de rand eromheen.'],[v.l+v.b,'Je telde maar twee zijden. Een rechthoek heeft er vier.'],[2*v.l+v.b,'Je bent een zijde vergeten.']]:[[2*(v.l+v.b),'Dat is de omtrek. De oppervlakte is lengte × breedte.'],[v.l+v.b,'Bij oppervlakte vermenigvuldig je.'],[v.l*v.b*2,'Oppervlakte is lengte × breedte, niet keer 2.']],
  anders:v=>v.wat==='omtrek'?`Loop in gedachten om ${v.c.toLowerCase()} heen: ${v.l} + ${v.b} + ${v.l} + ${v.b} meter. Dat is de omtrek.`:`Stel je voor dat je tegels van 1 bij 1 meter legt: ${v.l} tegels in een rij, en ${v.b} rijen. Dat zijn ${v.l} × ${v.b} tegels.`
});
// ---------- Verbanden ----------
const MAANDEN=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
L({id:'B1.tabel',niv:5,dom:'B',sub:'tabellen',naam:'Informatie uit een tabel halen',
  uitleg:'Lees eerst de kop van de tabel: wat staat er in de rijen en de kolommen? Zoek dan de getallen die je nodig hebt.',
  gen(r){ const st0=r.int(0,6); const m=MAANDEN.slice(st0,st0+5); const w=m.map(()=>r.int(3,15)*5); const n=r.naam(); const wat=r.pick(['verschil','totaal']); let i=r.int(0,4),j; do{j=r.int(0,4)}while(j===i||w[j]===w[i]); return {m,w,n,wat,i,j} },
  vraag:v=>`${v.n} houdt bij hoeveel euro er per maand op de spaarrekening komt.<div class="vtabel">${vtabelHtml(['Maand','Gespaard (€)'],v.m.map((x,k)=>[x,v.w[k]]))}</div>${v.wat==='verschil'?`Hoeveel euro spaarde ${v.n} in ${v.m[v.i]} meer of minder dan in ${v.m[v.j]}? (Geef het verschil.)`:`Hoeveel euro spaarde ${v.n} in deze vijf maanden samen?`}`,
  antw:v=>v.wat==='verschil'?Math.abs(v.w[v.i]-v.w[v.j]):v.w.reduce((a,b)=>a+b,0), eenheid:'€',
  stappen:v=>v.wat==='verschil'?[st(`${v.m[v.i]}: € ${v.w[v.i]}`,v.w[v.i]),st(`${v.m[v.j]}: € ${v.w[v.j]}`,v.w[v.j]),st(`Verschil: ${Math.max(v.w[v.i],v.w[v.j])} − ${Math.min(v.w[v.i],v.w[v.j])} = ${Math.abs(v.w[v.i]-v.w[v.j])}`,Math.abs(v.w[v.i]-v.w[v.j]))]:[st(`${v.w.join(' + ')}`),st(`= ${v.w.reduce((a,b)=>a+b,0)}`,v.w.reduce((a,b)=>a+b,0))],
  fouten:v=>v.wat==='verschil'?[[v.w[v.i]+v.w[v.j],'Je telde op. Het verschil krijg je door af te trekken.'],[v.w[v.i],'Dat is alleen het bedrag van '+v.m[v.i]+'.']]:[[v.w.reduce((a,b)=>a+b,0)-v.w[4],'Je bent een maand vergeten.'],[v.w.reduce((a,b)=>a+b,0)-v.w[0],'Je bent een maand vergeten.']],
  anders:v=>`Wijs met je vinger in de tabel: zoek eerst de kolom van de maand, lees dan het bedrag eronder. Schrijf de getallen die je nodig hebt op kladpapier voordat je gaat rekenen.`
});
const SPORTEN=['voetbal','hockey','turnen','tennis','dansen','zwemmen','basketbal'];
L({id:'B1.staaf',niv:5,dom:'B',sub:'grafieken',naam:'Staafdiagram aflezen',
  uitleg:'Bij een staafdiagram lees je de hoogte van de staaf af op de verticale as. Kijk goed hoeveel één hokje waard is.',
  gen(r){ const s=r.shuffle(SPORTEN).slice(0,5); const stap=r.pick([2,5]); const w=s.map(()=>r.int(1,8)*stap); let i=r.int(0,4),j; do{j=r.int(0,4)}while(j===i||w[i]===w[j]); return {s,w,stap,i,j,wat:r.pick(['meer','totaal'])} },
  vraag:v=>v.wat==='meer'?`In het diagram zie je welke sport de leerlingen van een school het leukst vinden. Hoeveel leerlingen kiezen ${v.s[v.i]} meer of minder dan ${v.s[v.j]}? Geef het verschil.`:`In het diagram zie je welke sport leerlingen het leukst vinden. Hoeveel leerlingen kiezen ${v.s[v.i]} of ${v.s[v.j]} samen?`,
  fig:v=>FIG.staaf(v.s,v.w,{ymax:Math.max(...v.w)+v.stap*2-Math.max(...v.w)%v.stap,ys:v.stap,yl:'aantal leerlingen'}),
  antw:v=>v.wat==='meer'?Math.abs(v.w[v.i]-v.w[v.j]):v.w[v.i]+v.w[v.j],
  stappen:v=>[st(`${v.s[v.i]}: ${v.w[v.i]} leerlingen`,v.w[v.i]),st(`${v.s[v.j]}: ${v.w[v.j]} leerlingen`,v.w[v.j]),st(v.wat==='meer'?`Verschil: ${Math.abs(v.w[v.i]-v.w[v.j])}`:`Samen: ${v.w[v.i]+v.w[v.j]}`,v.wat==='meer'?Math.abs(v.w[v.i]-v.w[v.j]):v.w[v.i]+v.w[v.j])],
  fouten:v=>[[v.wat==='meer'?v.w[v.i]+v.w[v.j]:Math.abs(v.w[v.i]-v.w[v.j]),v.wat==='meer'?'Je telde op, maar de vraag gaat over het verschil.':'Je trok af, maar de vraag is hoeveel samen.'],[v.w[v.i]/v.stap,'Je telde de hokjes. Eén hokje is '+v.stap+' leerlingen.'],[v.w[v.i],'Dat is alleen '+v.s[v.i]+'.']],
  anders:v=>`Leg een liniaal horizontaal tegen de bovenkant van de staaf en kijk welk getal je op de as raakt. Elk hokje is hier ${v.stap} leerlingen.`
});
L({id:'B1.patroon',niv:5,dom:'B',sub:'formules',naam:'Een regelmaat voortzetten',
  uitleg:'Bij een vaste groei per stap: begin bij de startwaarde en tel er voor elke stap hetzelfde bij. Na 8 stappen is het startwaarde + 8 × groei.',
  gen(r){ const s=r.int(5,30),g=r.int(2,9),w=r.int(6,15); return {s,g,w,c:r.pick([['Een zonnebloem is','cm en groeit elke week','cm. Hoe lang is de zonnebloem na','weken?','cm'],['Op je spaarrekening staat','euro. Je zet er elke week','euro bij. Hoeveel staat erop na','weken?','€'],['Een kanaal heeft','volgers en krijgt er elke dag','bij. Hoeveel volgers na','dagen?','']])} },
  vraag:v=>`${v.c[0]} ${v.s} ${v.c[1]} ${v.g} ${v.c[2]} ${v.w} ${v.c[3]}`,
  antw:v=>v.s+v.w*v.g, eenheid:v=>v.c[4],
  stappen:v=>[st(`Groei: ${v.w} × ${v.g} = ${v.w*v.g}`,v.w*v.g),st(`Begin erbij: ${v.s} + ${v.w*v.g} = ${v.s+v.w*v.g}`,v.s+v.w*v.g)],
  tabel:v=>({kop:['Stap','Waarde'],rijen:[[0,v.s],[1,v.s+v.g],[2,v.s+2*v.g],[v.w,v.s+v.w*v.g]],leeg:[[2,1],[3,1]]}),
  fouten:v=>[[v.w*v.g,'Je bent de beginwaarde vergeten.'],[v.s*v.w,'Je vermenigvuldigde de beginwaarde. Alleen de groei komt er elke stap bij.'],[v.s+(v.w-1)*v.g,'Tel de stappen goed: na '+v.w+' stappen is er '+v.w+' keer iets bijgekomen.']],
  anders:v=>({tekst:'Maak een tabel: bij elke stap komt er hetzelfde bij.',tabel:{kop:['Stap','Waarde'],rijen:[[0,v.s],[1,v.s+v.g],[2,v.s+2*v.g],[3,v.s+3*v.g],['…','…'],[v.w,v.s+v.w*v.g]]}}),
  v3:v=>({vraag:`${v.c[0]} ${v.s} ${v.c[1]} ${v.g} ${v.c[2]} ${v.w} ${v.c[3]} Leg uit hoe je dit uitrekent.`,
    goed:`Er komt ${v.w} keer ${v.g} bij, dat is ${v.w*v.g}. Plus het begin ${v.s} geeft ${v.s+v.w*v.g}.`,
    bijna:`Elke stap komt er ${v.g} bij. ${v.w} × ${v.g} = ${v.w*v.g}. Het antwoord is ${v.w*v.g}.`,
    fout:`Je begint met ${v.s} en dat wordt ${v.w} keer zo veel: ${v.s} × ${v.w} = ${v.s*v.w}.`,
    kijkwijzer:['Heb je de beginwaarde meegenomen?','Heb je de groei per stap keer het aantal stappen gedaan?','Staat er een duidelijk antwoord met een berekening?']})
});

// ===== Aanvullingen op het referentiekader (gaten in de dekking) =====
L({id:'G2.verdelen',niv:6,dom:'G',sub:'bewerkingen',naam:'Eerlijk verdelen: wat doe je met de rest?',verwar:['G2.delenrest'],
  uitleg:'Bij delen met rest bepaalt de vraag wat je met de rest doet. Moet iedereen mee (busjes, tafels)? Dan rond je naar boven af. Gaat het om volle groepjes of pakjes? Dan rond je naar beneden af.',
  gen(r){ const g=r.pick([4,5,6,8,9,12]); let n; do{ n=r.int(40,200) }while(n%g===0); return {g,n,t:r.pick(['op','af']),c:r.pick([['leerlingen','auto’s met plek voor','Hoeveel auto’s zijn er nodig om iedereen te vervoeren?','op'],['flesjes','kratjes van','Hoeveel volle kratjes kun je vullen?','af'],['spelers','teams van','Hoeveel volledige teams kun je maken?','af'],['gasten','tafels voor','Hoeveel tafels zijn er nodig zodat iedereen zit?','op']])} },
  vraag:v=>`Er zijn ${v.n} ${v.c[0]}. Je verdeelt ze over ${v.c[1]} ${v.g}. ${v.c[2]}`,
  antw:v=>v.c[3]==='op'?Math.ceil(v.n/v.g):Math.floor(v.n/v.g),
  stappen:v=>[st(`${v.n} : ${v.g} = ${Math.floor(v.n/v.g)} rest ${v.n%v.g}`,Math.floor(v.n/v.g)),st(v.c[3]==='op'?`De rest moet ook mee: ${Math.ceil(v.n/v.g)}`:`Alleen volle groepjes tellen: ${Math.floor(v.n/v.g)}`,v.c[3]==='op'?Math.ceil(v.n/v.g):Math.floor(v.n/v.g))],
  fouten:v=>v.c[3]==='op'?[[Math.floor(v.n/v.g),'Dan blijven er '+(v.n%v.g)+' over. Die moeten ook mee.'],[v.n%v.g,'Dat is de rest.']]:[[Math.ceil(v.n/v.g),'Het laatste groepje is niet vol.'],[v.n%v.g,'Dat is de rest.']],
  anders:v=>`Teken het: zet ${v.g} ${v.c[0]} in een rij. Hoeveel volle rijen krijg je, en wat blijft er over? Wat betekent dat hier?`
});
L({id:'M3.temperatuur',niv:7,dom:'M',sub:'eenheden',naam:'Temperatuur: rekenen onder en boven nul',verwar:['G3.negatief'],
  uitleg:'Op een thermometer tel je het verschil in stappen. Van −4 °C naar 7 °C: eerst 4 graden naar 0, dan nog 7. Samen 11 graden.',
  gen(r){ const a=-r.int(2,12),b=r.int(1,15); return {a,b,t:r.pick(['verschil','eind']),d:r.int(3,9),c:r.pick(['In Oostenrijk op wintersport','In een dorp in de bergen van Zwitserland','In Noorwegen'])} },
  vraag:v=>v.t==='verschil'?`${v.c} is het ’s ochtends ${String(v.a).replace('-','−')} °C. ’s Middags is het ${v.b} °C. Hoeveel graden is de temperatuur gestegen?`:`${v.c} is het ’s middags ${v.b} °C. ’s Nachts daalt de temperatuur ${v.b+v.d} graden. Hoeveel graden onder nul is het dan?`,
  antw:v=>v.t==='verschil'?v.b-v.a:v.d, eenheid:v=>v.t==='verschil'?'graden':'graden onder nul',
  stappen:v=>v.t==='verschil'?[st(`Van ${String(v.a).replace('-','−')} naar 0: ${-v.a} graden`,-v.a),st(`Van 0 naar ${v.b}: ${v.b} graden`,v.b),st(`Samen: ${-v.a} + ${v.b} = ${v.b-v.a}`,v.b-v.a)]:[st(`Van ${v.b} naar 0: ${v.b} graden`,v.b),st(`Nog ${v.b+v.d} − ${v.b} = ${v.d} graden eronder: −${v.d} °C`,v.d)],
  fouten:v=>v.t==='verschil'?[[v.b+v.a>0?v.b+v.a:v.b,'Je trok af. Onder nul en boven nul tel je bij elkaar op.'],[v.b,'Vergeet het stuk onder nul niet.'],[-v.a,'Dat is alleen het stuk onder nul. Tel het stuk boven nul erbij.']]:[[v.b+v.d,'Dat is de daling. Hoeveel is er onder nul over?'],[v.b,'Dat is de temperatuur overdag.']],
  anders:v=>({tekst:'Teken een thermometer als getallenlijn en tel de stappen.',svg:FIG.lijn(Math.min(v.a,-v.d)-1,Math.max(v.b,1)+1,1,[{x:v.t==='verschil'?v.a:v.b,label:String(v.t==='verschil'?v.a:v.b).replace('-','−')+'°'},{x:v.t==='verschil'?v.b:-v.d,label:String(v.t==='verschil'?v.b:-v.d).replace('-','−')+'°',k:'b'}],5)})
});
L({id:'B4.cirkeldiagram',niv:8,dom:'B',sub:'grafieken',naam:'Cirkeldiagram: percentage en graden',rm:true,dec:1,
  uitleg:'Een hele cirkel is 360° = 100%. 1% is dus 3,6°. Van graden naar procent: delen door 3,6.',
  gen(r){ const d=r.pick([[50,25,15,10],[40,30,20,10],[45,25,20,10],[35,30,25,10],[60,20,15,5]]); const l=r.shuffle(['gamen','sporten','social media','huiswerk','muziek']).slice(0,4); return {d,l,i:r.int(0,3),t:r.pick(['graden','procent'])} },
  vraag:v=>`Het cirkeldiagram laat zien waaraan leerlingen hun vrije tijd besteden. ${v.t==='graden'?`${v.l[v.i][0].toUpperCase()+v.l[v.i].slice(1)} is ${v.d[v.i]}%. Hoeveel graden is dat stuk van de cirkel?`:`Het stuk ${v.l[v.i]} is ${nl(v.d[v.i]*3.6)}°. Hoeveel procent is dat?`}`,
  fig:v=>FIG.taart(v.d.map((w,i)=>({w,label:v.l[i]+(i===v.i?'':' '+w+'%')}))),
  antw:v=>v.t==='graden'?rondaf(v.d[v.i]*3.6,1):v.d[v.i], eenheid:v=>v.t==='graden'?'graden':'%',
  stappen:v=>v.t==='graden'?[st(`100% = 360°, dus 1% = 3,6°`,3.6),st(`${v.d[v.i]} × 3,6 = ${nl(v.d[v.i]*3.6)}°`,rondaf(v.d[v.i]*3.6,1))]:[st(`360° = 100%, 1% = 3,6°`,3.6),st(`${nl(v.d[v.i]*3.6)} : 3,6 = ${v.d[v.i]}%`,v.d[v.i])],
  fouten:v=>v.t==='graden'?[[v.d[v.i],'Dat is het percentage. Reken om naar graden: keer 3,6.'],[rondaf(v.d[v.i]*3.6/10,1),'1% = 3,6°.'],[rondaf(v.d[v.i]/3.6,1),'Van procent naar graden vermenigvuldig je met 3,6.']]:[[rondaf(v.d[v.i]*3.6,1),'Dat zijn graden.'],[rondaf(v.d[v.i]*3.6/360,2),'Vergeet niet keer 100.'],[rondaf(v.d[v.i]*3.6*3.6,1),'Van graden naar procent deel je door 3,6.']],
  anders:v=>`Een kwart cirkel is 90° en dat is 25%. Hoeveel graden hoort bij 1%? En bij ${v.d[v.i]}%?`
});
L({id:'M4.prijsm2',niv:8,dom:'M',sub:'oppervlak',naam:'Prijs per m²: vloer en snijverlies',rm:true,ctx:true,verwar:['M3.oppeenheden'],
  uitleg:'Reken eerst de oppervlakte uit in m². Komt er snijverlies bij, tel dat percentage erbij. Je koopt hele pakken: rond naar boven af.',
  gen(r){ return {l:r.pick([3,3.5,4,4.5,5]),b:r.pick([2.5,3,3.5,4]),pak:r.pick([2,2.2,2.5]),prijs:r.pick([19.95,24.95,29.95]),sv:10} },
  vraag:v=>`${bron('🪵 Laminaat Eiken Natuur',`<p>Pak = ${nl(v.pak)} m² · ${eur(v.prijs,true)} per pak</p><p class="bronvoet">Reken op ${v.sv}% snijverlies · Dikte 8 mm · Geschikt voor vloerverwarming</p>`)}Je slaapkamer is ${nl(v.l)} m bij ${nl(v.b)} m. Hoeveel pakken laminaat moet je kopen?`,
  antw:v=>Math.ceil(rondaf(v.l*v.b*1.1/v.pak,6)),
  stappen:v=>[st(`Oppervlakte: ${nl(v.l)} × ${nl(v.b)} = ${nl(v.l*v.b)} m²`,rondaf(v.l*v.b,2)),st(`Plus 10%: ${nl(v.l*v.b)} × 1,1 = ${nl(rondaf(v.l*v.b*1.1,3))} m²`,rondaf(v.l*v.b*1.1,3)),st(`${nl(rondaf(v.l*v.b*1.1,3))} : ${nl(v.pak)} ≈ ${nl(rondaf(v.l*v.b*1.1/v.pak,2))}, dus ${Math.ceil(rondaf(v.l*v.b*1.1/v.pak,6))} pakken`,Math.ceil(rondaf(v.l*v.b*1.1/v.pak,6)))],
  fouten:v=>[[Math.ceil(rondaf(v.l*v.b/v.pak,6)),'Je vergat het snijverlies.'],[Math.floor(rondaf(v.l*v.b*1.1/v.pak,6)),'Met naar beneden afronden heb je te weinig.'],[Math.ceil(rondaf(2*(v.l+v.b)/v.pak,6)),'Dat is de omtrek. Voor een vloer heb je de oppervlakte nodig.']],
  anders:v=>`Drie stappen: hoeveel m² is de kamer, hoeveel m² met 10% extra, hoeveel pakken van ${nl(v.pak)} m² zijn dat (hele pakken)?`
});
L({id:'M5.tijdzone',niv:9,dom:'M',sub:'tijd',naam:'Tijdzones en vliegtijd',
  uitleg:'Reken eerst de aankomsttijd uit in de tijd van vertrek (vertrek + vliegduur). Tel daarna het tijdsverschil erbij op of trek het eraf.',
  gen(r){ const [stad,dt]=r.pick([['New York',-6],['Curaçao',-5],['Dubai',3],['Bangkok',6],['Lissabon',-1],['Tokio',8]]); let v,d; do{ v=r.int(16,44)*15; d=r.int(10,60)*15 }while(new Set([v+d+dt*60,v+d,v+d-dt*60,v+dt*60].map(tijdStr)).size<4); return {stad,dt,v,d} },
  vraag:v=>`Je vliegt van Amsterdam naar ${v.stad}. Vertrek ${tijdStr(v.v)} (Nederlandse tijd), vliegtijd ${Math.floor(v.d/60)} uur${v.d%60?' en '+v.d%60+' minuten':''}. In ${v.stad} is het ${Math.abs(v.dt)} uur ${v.dt<0?'vroeger':'later'} dan in Nederland. Hoe laat is het in ${v.stad} als je landt? (24-uursklok; het kan al de volgende dag zijn)`,
  opties:v=>{ const nl_=v.v+v.d,juist=nl_+v.dt*60; return [[tijdStr(juist),true],[tijdStr(nl_),false,'Dat is de Nederlandse tijd. Reken nog om naar de lokale tijd.'],[tijdStr(nl_-v.dt*60),false,`In ${v.stad} is het ${v.dt<0?'vroeger':'later'}: je moet ${v.dt<0?'eraf halen':'erbij tellen'}.`],[tijdStr(v.v+v.dt*60),false,'Vergeet de vliegtijd niet.']] },
  stappen:v=>[st(`Landen in Nederlandse tijd: ${tijdStr(v.v)} + ${Math.floor(v.d/60)}:${String(v.d%60).padStart(2,'0')} = ${tijdStr(v.v+v.d)}`),st(`Tijdsverschil ${v.dt>0?'+':'−'}${Math.abs(v.dt)} uur: ${tijdStr(v.v+v.d+v.dt*60)}`),st(`In minuten na middernacht: ${((v.v+v.d+v.dt*60)%1440+1440)%1440}`,((v.v+v.d+v.dt*60)%1440+1440)%1440)],
  anders:v=>`Doe het in twee stappen op een tijdlijn: eerst vliegen (Nederlandse klok), dan de klok verzetten.`
});
L({id:'M6.download',niv:10,dom:'M',sub:'eenheden',naam:'Downloadsnelheid: Mbit/s en MB',rm:true,dec:1,verwar:['G7.voorvoegsels'],
  uitleg:'Internetsnelheid staat in megabit per seconde (Mbit/s), bestanden in megabyte (MB). 1 byte = 8 bit. Een bestand van 100 MB is dus 800 Mbit.',
  gen(r){ return {s:r.pick([50,100,200,400]),f:r.pick([1.5,2,4,6.5,12,25]),wat:r.pick(['een game-update','een film','een app'])} },
  vraag:v=>`Je downloadt ${v.wat} van ${nl(v.f)} GB. Je internet haalt ${v.s} Mbit/s. Hoeveel minuten duurt het downloaden? Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.f*1000*8/v.s/60,1), eenheid:'minuten',
  stappen:v=>[st(`${nl(v.f)} GB = ${nl(v.f*1000)} MB`,v.f*1000),st(`× 8 = ${nl(v.f*8000)} Mbit`,v.f*8000),st(`${nl(v.f*8000)} : ${v.s} = ${nl(v.f*8000/v.s)} seconden`,rondaf(v.f*8000/v.s,2)),st(`: 60 ≈ ${nl(rondaf(v.f*8000/v.s/60,1))} minuten`,rondaf(v.f*8000/v.s/60,1))],
  fouten:v=>[[rondaf(v.f*1000/v.s/60,1),'Je vergat dat 1 byte = 8 bit.'],[rondaf(v.f*8000/v.s,1),'Dat zijn seconden.'],[rondaf(v.f*1000*8/v.s/100,1),'Een minuut heeft 60 seconden.']],
  anders:v=>`Zet alles in dezelfde eenheid: hoeveel megabit is het bestand, en hoeveel megabit gaat er per seconde door?`
});
L({id:'B6.misleidend',niv:10,dom:'B',sub:'grafieken',naam:'Misleidende grafieken herkennen',rm:true,dec:1,
  uitleg:'Begint de verticale as niet bij 0, dan lijken verschillen veel groter dan ze zijn. Reken altijd met de getallen, niet met de lengte van de staven.',
  gen(r){ const a=r.pick([900,950,1000,1200]),d=r.pick([30,40,50,60]),y0=a-r.pick([20,30])-(a%50); return {a,b:a+d,d,y0:Math.floor((a-20)/50)*50,c:r.pick(['Aantal leerlingen van de school','Bezoekers van het zwembad per week','Volgers van de schoolaccount'])} },
  vraag:v=>`${v.c}: vorig jaar ${v.a}, dit jaar ${v.b}. In de grafiek lijkt de staaf veel langer geworden. Met hoeveel procent is het aantal echt gestegen? Rond af op 1 decimaal.`,
  fig:v=>FIG.staaf(['vorig jaar','dit jaar'],[v.a,v.b],{ymin:v.y0,ymax:v.y0+Math.ceil((v.b-v.y0+10)/20)*20,ys:20,yl:'aantal'}),
  antw:v=>rondaf(v.d/v.a*100,1), eenheid:'%',
  stappen:v=>[st(`De as begint bij ${v.y0}, niet bij 0`),st(`Echte stijging: ${v.b} − ${v.a} = ${v.d}`,v.d),st(`${v.d} : ${v.a} × 100 ≈ ${nl(rondaf(v.d/v.a*100,1))}%`,rondaf(v.d/v.a*100,1))],
  fouten:v=>[[rondaf((v.b-v.y0)/(v.a-v.y0)*100-100,1),'Je keek naar de lengte van de staven. Die is misleidend: de as begint niet bij 0.'],[v.d,'Dat is het verschil in aantal.'],[rondaf(v.d/v.b*100,1),'Deel door het oude aantal.']],
  anders:v=>`Kijk naar de as: hij begint bij ${v.y0}. Teken in gedachten de staven vanaf 0: dan zijn ze bijna even lang.`
});

// ===== Niveau 1 t/m 4 · voor de jongste rekenaars (ongeveer groep 3 t/m 6) =====
// Korte zinnen, kleine getallen, veel beeld: rekenrek, kralen, klok, munten, blokjes, getallenlijn en stroken.
// Contexten uit de belevingswereld van 6 tot 10 jaar: speeltuin, dieren, snoep, knikkers, verjaardag, zwembad.

// ---------- extra beelden voor jonge kinderen ----------
// rekenrek: twee rijen van 10 kralen, per vijf van kleur gewisseld; a kralen boven en b onder naar links geschoven
FIG.rekenrek=(a,b=0)=>{ let o=''; [a,b].forEach((n,r)=>{ const y=30+r*44; o+=`<line x1="20" y1="${y}" x2="540" y2="${y}" class="ax"/>`;
  for(let i=0;i<10;i++){ const links=i<n; const x=links?40+i*30:300+i*22; o+=`<circle cx="${x}" cy="${y}" r="12" class="${links?(i<5?'vlak a':'vlak b'):'vlak leeg'}"/>` } });
  return FIG.wrap(o,560,b===null?60:100) };
// klok met wijzers (u uur, m minuten)
FIG.klok=(u,m)=>{ const c=90,R=78; let o=`<circle cx="${c}" cy="${c}" r="${R}" class="vlak leeg" style="fill:var(--kaart)"/>`;
  for(let i=1;i<=12;i++){ const a=i*30*Math.PI/180; o+=FIG.t(c+56*Math.sin(a),c-56*Math.cos(a)+5,String(i),{fs:15}) }
  for(let i=0;i<60;i++){ const a=i*6*Math.PI/180, r1=i%5?74:68; o+=`<line x1="${c+r1*Math.sin(a)}" y1="${c-r1*Math.cos(a)}" x2="${c+R*Math.sin(a)}" y2="${c-R*Math.cos(a)}" class="ax" stroke-width="${i%5?1:2}"/>` }
  const am=m*6*Math.PI/180, au=((u%12)*30+m/2)*Math.PI/180;
  o+=`<line x1="${c}" y1="${c}" x2="${c+40*Math.sin(au)}" y2="${c-40*Math.cos(au)}" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/><line x1="${c}" y1="${c}" x2="${c+60*Math.sin(am)}" y2="${c-60*Math.cos(am)}" stroke="var(--acc)" stroke-width="4" stroke-linecap="round"/><circle cx="${c}" cy="${c}" r="5" fill="var(--ink)"/>`;
  return FIG.wrap(o,180,180,'style="max-width:220px"') };
// munten en briefjes (bedragen in euro)
FIG.munten=lijst=>{ let x=16,o=''; lijst.forEach(w=>{ if(w>=5){ o+=`<rect x="${x}" y="14" width="78" height="44" rx="5" class="vlak b"/>`+FIG.t(x+39,43,'€ '+w,{c:'op',fs:17}); x+=88 } else { o+=`<circle cx="${x+24}" cy="36" r="24" class="vlak a"/>`+FIG.t(x+24,42,w<1?Math.round(w*100)+' ct':'€ '+w,{c:'op',fs:w<1?13:15}); x+=56 } });
  return FIG.wrap(o,Math.max(200,x+10),72) };
// blokjes: honderdvlakken, tienstaven en losse eenheden
FIG.blokjes=(h,t,e)=>{ let x=12,o=''; for(let i=0;i<h;i++){ o+=`<rect x="${x}" y="8" width="70" height="70" class="vlak a"/>`; for(let k=1;k<10;k++) o+=`<line x1="${x+k*7}" y1="8" x2="${x+k*7}" y2="78" stroke="#fff" stroke-width=".6"/><line x1="${x}" y1="${8+k*7}" x2="${x+70}" y2="${8+k*7}" stroke="#fff" stroke-width=".6"/>`; x+=80 }
  for(let i=0;i<t;i++){ o+=`<rect x="${x}" y="8" width="8" height="70" class="vlak b"/>`; x+=12 } x+=6;
  for(let i=0;i<e;i++){ o+=`<rect x="${x+(i%3)*11}" y="${56-Math.floor(i/3)*11}" width="8" height="8" class="vlak c"/>` }
  return FIG.wrap(o,Math.max(220,x+40),86) };
// rij plaatjes in groepjes (bv. 3 groepjes van 4 appels)
FIG.groepjes=(g,n,emoji)=>{ let o=''; const bw=Math.min(120,540/g); for(let i=0;i<g;i++){ o+=`<rect x="${12+i*bw}" y="6" width="${bw-10}" height="${18+Math.ceil(n/3)*30}" rx="10" class="vlak leeg"/>`;
  for(let k=0;k<n;k++) o+=`<text x="${12+i*bw+16+(k%3)*28}" y="${36+Math.floor(k/3)*30}" font-size="22">${emoji}</text>` }
  return FIG.wrap(o,Math.max(200,12+g*bw),30+Math.ceil(n/3)*30) };
// één stapel: alles bij elkaar, vijf per rij (voor verdelen, zodat de figuur het antwoord niet verraadt)
FIG.stapel=(n,emoji)=>{ let o=`<rect x="8" y="6" width="176" height="${18+Math.ceil(n/5)*30}" rx="10" class="vlak leeg"/>`; for(let k=0;k<n;k++) o+=`<text x="${18+(k%5)*32}" y="${36+Math.floor(k/5)*30}" font-size="22">${emoji}</text>`; return FIG.wrap(o,200,30+Math.ceil(n/5)*30,'style="max-width:240px"') };
// hokjesfiguur (rechthoek in hokjes) voor omtrek en oppervlakte
FIG.hokjes=(b,h)=>{ const s=Math.min(34,300/Math.max(b,h)); let o=''; for(let i=0;i<b;i++) for(let j=0;j<h;j++) o+=`<rect x="${20+i*s}" y="${10+j*s}" width="${s}" height="${s}" class="vlak leeg" style="fill:color-mix(in srgb,var(--acc) 22%,transparent)"/>`;
  o+=`<rect x="20" y="10" width="${b*s}" height="${h*s}" fill="none" stroke="var(--ink)" stroke-width="3"/>`; return FIG.wrap(o,40+b*s,20+h*s,'style="max-width:420px"') };

const DIEREN=[['konijn','konijnen','🐰'],['kip','kippen','🐔'],['vis','vissen','🐟'],['eend','eenden','🦆'],['poes','poezen','🐱']];
const SNOEP=[['knikker','knikkers','🔵'],['snoepje','snoepjes','🍬'],['appel','appels','🍎'],['sticker','stickers','⭐'],['koekje','koekjes','🍪']];
const kind = r => r.pick(['Mila','Sem','Noor','Daan','Yara','Finn','Lotte','Adam','Zoë','Liam','Fenna','Mohammed','Saar','Bram']);
const uurTekst = (u,m) => { const uu=x=>((x-1)%12+12)%12+1; if(m===0) return uu(u)+' uur'; if(m===30) return 'half '+uu(u+1); if(m===15) return 'kwart over '+uu(u); if(m===45) return 'kwart voor '+uu(u+1); return m<30?m+' over '+uu(u):(60-m)+' voor '+uu(u+1) };

// ================= NIVEAU 1 (rekenen tot 20, eerste stappen tot 100) =================
L({id:'G01.tellen',niv:1,dom:'G',sub:'getalbegrip',naam:'Hoeveel kralen? Tellen met het rekenrek',
  uitleg:'Tel niet één voor één. Kijk naar de kleuren: een rij van vijf zie je in één keer. Vijf en nog twee is zeven.',
  gen(r){ const a=r.int(3,10),b=r.ja(.5)?r.int(0,10):0; return {a,b} },
  vraag:v=>v.b?`Hoeveel kralen zijn naar links geschoven? Tel boven en onder samen.`:`Hoeveel kralen zijn naar links geschoven?`,
  fig:v=>FIG.rekenrek(v.a,v.b),
  antw:v=>v.a+v.b,
  stappen:v=>[st(`Boven: ${v.a>5?'5 en nog '+(v.a-5):v.a}`,v.a),st(v.b?`Onder: ${v.b>5?'5 en nog '+(v.b-5):v.b}`:'Onder: niets',v.b),st(`Samen: ${v.a+v.b}`,v.a+v.b)],
  fouten:v=>[[v.a,'Je telde alleen de bovenste rij.'],[v.a+v.b+1,'Tel nog eens. Gebruik de rijtjes van vijf.'],[Math.max(1,v.a+v.b-1),'Je bent er één vergeten. Kijk naar de rijtjes van vijf.']],
  anders:v=>`Een rij van 5 oranje kralen ken je meteen. Daarna komen de blauwe kralen. Boven: ${v.a}${v.b?', onder: '+v.b:''}.`
});
L({id:'G01.plusmin',niv:1,dom:'G',sub:'bewerkingen',naam:'Plus en min tot 20',verwar:['G01.splitsen'],
  uitleg:'Bij plus komt er iets bij, bij min gaat er iets af. Over de 10? Maak eerst 10 vol en doe dan de rest.',
  gen(r){ const op=r.ja()?'+':'−'; let a,b; if(op==='+'){ a=r.int(3,12); b=r.int(2,20-a) } else { a=r.int(8,20); b=r.int(2,Math.min(9,a-1)) } const [e,m,i]=r.pick(SNOEP); return {op,a,b,e,m,i,k:kind(r)} },
  vraag:v=>v.op==='+'?`${v.k} heeft ${v.a} ${v.m}. ${v.k} krijgt er ${v.b} bij. Hoeveel ${v.m} zijn het nu?`:`${v.k} heeft ${v.a} ${v.m}. ${v.k} geeft er ${v.b} weg. Hoeveel ${v.m} zijn er over?`,
  antw:v=>v.op==='+'?v.a+v.b:v.a-v.b,
  stappen:v=>{ const z=v.op==='+'?v.a+v.b:v.a-v.b; if(v.op==='+'&&v.a<10&&z>10) return [st(`${v.a} + ${10-v.a} = 10`,10),st(`10 + ${v.b-(10-v.a)} = ${z}`,z)]; if(v.op==='−'&&v.a>10&&z<10) return [st(`${v.a} − ${v.a-10} = 10`,10),st(`10 − ${v.b-(v.a-10)} = ${z}`,z)]; return [st(`${v.a} ${v.op} ${v.b}`),st(`= ${z}`,z)] },
  fouten:v=>[[v.op==='+'?Math.abs(v.a-v.b):v.a+v.b,v.op==='+'?'Er komen er juist bij. Dan doe je plus.':'Er gaan er juist af. Dan doe je min.'],[(v.op==='+'?v.a+v.b:v.a-v.b)+1,'Bijna! Tel nog eens precies.'],[Math.max(0,(v.op==='+'?v.a+v.b:v.a-v.b)-1),'Bijna! Tel nog eens precies.']],
  anders:v=>({tekst:`Spring op de getallenlijn. Begin bij ${v.a} en spring ${v.b} ${v.op==='+'?'vooruit':'terug'}.`,svg:FIG.lijn(0,20,1,[{x:v.a,label:String(v.a)},{x:v.op==='+'?v.a+v.b:v.a-v.b,label:'?',k:'b'}],2)})
});
L({id:'G01.splitsen',niv:1,dom:'G',sub:'getalbegrip',naam:'Splitsen en aanvullen',verwar:['G01.plusmin'],
  uitleg:'Splitsen betekent: een getal in twee stukken verdelen. 10 = 6 en 4. Ken je de "vriendjes van 10", dan reken je veel sneller.',
  gen(r){ const t=r.pick([10,10,10,8,9,12,15,20]); const a=r.int(1,t-1); const [e,m,i]=r.pick(SNOEP); return {t,a,m,i,k:kind(r)} },
  vraag:v=>`In de doos passen ${v.t} ${v.m}. Er zitten er al ${v.a} in. Hoeveel ${v.m} passen er nog bij?`,
  fig:v=>v.t<=10?FIG.rekenrek(v.a,null):FIG.rekenrek(Math.min(10,v.a),Math.max(0,v.a-10)),
  antw:v=>v.t-v.a,
  stappen:v=>[st(`${v.a} en hoeveel is samen ${v.t}?`),st(`${v.a} + ${v.t-v.a} = ${v.t}`,v.t-v.a)],
  fouten:v=>[[v.t+v.a,'Je telde alles op. Je zoekt wat er nog bij past.'],[v.a,'Dat is wat er al in zit.'],[v.t-v.a+1,'Bijna. Tel vanaf '+v.a+' door tot '+v.t+'.']],
  anders:v=>`Tel vanaf ${v.a} door tot ${v.t} op je vingers: ${Array.from({length:Math.min(6,v.t-v.a)},(_,i)=>v.a+i+1).join(', ')}${v.t-v.a>6?' …':''}. Hoeveel vingers heb je gebruikt?`
});
L({id:'G01.buren',niv:1,dom:'G',sub:'getalbegrip',naam:'Getallen tot 100: buren en tientallen',
  uitleg:'Elk getal heeft een buurman ervoor (1 minder) en erna (1 meer). Bij tientallen tel je met sprongen van 10.',
  gen(r){ return {x:r.int(11,98),t:r.pick(['na','voor','plus10','min10'])} },
  vraag:v=>v.t==='na'?`Welk getal komt direct na ${v.x}?`:v.t==='voor'?`Welk getal komt direct vóór ${v.x}?`:v.t==='plus10'?`Je springt 10 verder dan ${v.x}. Waar kom je uit?`:`Je springt 10 terug vanaf ${v.x}. Waar kom je uit?`,
  antw:v=>v.t==='na'?v.x+1:v.t==='voor'?v.x-1:v.t==='plus10'?v.x+10:v.x-10,
  stappen:v=>[st(v.t==='na'||v.t==='voor'?`Eén ${v.t==='na'?'meer':'minder'} dan ${v.x}`:`De tientallen ${v.t==='plus10'?'gaan 1 omhoog':'gaan 1 omlaag'}, de eenheden blijven ${v.x%10}`),st(`${v.t==='na'?v.x+1:v.t==='voor'?v.x-1:v.t==='plus10'?v.x+10:v.x-10}`,v.t==='na'?v.x+1:v.t==='voor'?v.x-1:v.t==='plus10'?v.x+10:v.x-10)],
  fouten:v=>v.t==='plus10'||v.t==='min10'?[[v.t==='plus10'?v.x+1:v.x-1,'Je sprong 1, maar het moest 10 zijn.'],[v.t==='plus10'?v.x-10:v.x+10,'Verkeerde kant op.']]:[[v.t==='na'?v.x-1:v.x+1,'Andere kant op: '+(v.t==='na'?'erna is één meer.':'ervoor is één minder.')],[v.t==='na'?v.x+10:v.x-10,'Je sprong 10, maar het is maar 1.']],
  anders:v=>({tekst:'Kijk op de getallenlijn.',svg:FIG.lijn(Math.floor(v.x/10)*10-10<0?0:Math.floor(v.x/10)*10-10,Math.floor(v.x/10)*10+20,1,[{x:v.x,label:String(v.x)}],5)})
});
L({id:'V01.dubbel',niv:1,dom:'V',sub:'vtabel',naam:'Dubbel en de helft',
  uitleg:'Dubbel is twee keer zoveel: 6 en 6 is 12. De helft is eerlijk verdelen over twee: de helft van 12 is 6.',
  gen(r){ const x=r.int(2,10); const [e,m,i]=r.pick(SNOEP); return {x,dub:r.ja(),m,i,k:kind(r)} },
  vraag:v=>v.dub?`${v.k} heeft ${v.x} ${v.m}. Oma geeft er net zoveel bij. Hoeveel ${v.m} heeft ${v.k} nu?`:`${v.k} en een vriendje verdelen ${2*v.x} ${v.m} eerlijk. Hoeveel krijgt ieder?`,
  fig:v=>v.dub?FIG.groepjes(2,v.x,v.i):FIG.stapel(2*v.x,v.i),
  antw:v=>v.dub?2*v.x:v.x,
  stappen:v=>v.dub?[st(`Dubbel ${v.x} = ${v.x} + ${v.x}`),st(`= ${2*v.x}`,2*v.x)]:[st(`${2*v.x} in twee gelijke groepjes`),st(`ieder ${v.x}`,v.x)],
  fouten:v=>v.dub?[[v.x+2,'Je deed er 2 bij. Dubbel is er net zoveel bij.'],[v.x,'Dat is wat '+v.k+' eerst had.']]:[[2*v.x,'Dat is alles samen. Je moet verdelen over twee.'],[v.x+1,'Kijk of beide groepjes even groot zijn.']],
  anders:v=>`Leg de ${v.m} in twee rijtjes naast elkaar, steeds één links en één rechts. In elk rijtje zitten er ${v.x}.`
});
L({id:'V01.eerlijk',niv:1,dom:'V',sub:'vtabel',naam:'Eerlijk verdelen',
  uitleg:'Eerlijk verdelen: iedereen krijgt evenveel. Deel uit, steeds één per kind, tot alles op is.',
  gen(r){ const g=r.int(2,4),n=r.int(2,5); const [e,m,i]=r.pick(SNOEP); return {g,n,tot:g*n,m,i} },
  vraag:v=>`Er zijn ${v.tot} ${v.m}. ${v.g} kinderen verdelen ze eerlijk. Hoeveel ${v.m} krijgt elk kind?`,
  fig:v=>FIG.stapel(v.tot,v.i),
  antw:v=>v.n,
  stappen:v=>[st(`${v.tot} verdelen over ${v.g} kinderen`),st(`${v.g} × ${v.n} = ${v.tot}, dus ieder ${v.n}`,v.n)],
  fouten:v=>[[v.tot-v.g,'Je trok het aantal kinderen eraf. Je moet verdelen.'],[v.g,'Dat is het aantal kinderen.'],[v.n+1,'Dan heb je te weinig. Tel nog eens.']],
  anders:v=>`Teken ${v.g} rondjes voor de kinderen. Zet om de beurt een streepje in elk rondje tot je ${v.tot} streepjes hebt.`
});
L({id:'M01.klok',niv:1,dom:'M',sub:'tijd',naam:'Klokkijken: hele en halve uren',
  uitleg:'De kleine wijzer wijst het uur aan. Staat de grote wijzer op de 12, dan is het een heel uur. Op de 6 is het half: half 4 is een half uur vóór 4 uur.',
  gen(r){ const u=r.int(1,12),m=r.pick([0,30]); return {u,m} },
  vraag:v=>`Hoe laat is het op de klok?`,
  fig:v=>FIG.klok(v.u,v.m),
  opties:v=>{ const goed=uurTekst(v.u,v.m); const f=[v.m===30?[uurTekst(v.u,0),'Bij half kijk je naar het volgende uur: half 4 is vóór 4 uur.']:[uurTekst(v.u-1,30),'Staat de grote wijzer op 12, dan is het een heel uur.'],[v.m===30?'half '+(((v.u-1)%12+12)%12+1):uurTekst(v.u+1,0),'Kijk goed naar de kleine wijzer.'],[uurTekst(v.u+6,v.m),'Je verwisselde de wijzers. De kleine wijzer geeft het uur.']];
    const u=[]; f.forEach(x=>{ if(x[0]!==goed&&!u.some(y=>y[0]===x[0])) u.push(x) }); return [[goed,true]].concat(u.slice(0,3).map(x=>[x[0],false,x[1]])) },
  anders:v=>`Kijk eerst naar de grote (oranje) wijzer: ${v.m===0?'die staat op 12, dus het is een heel uur':'die staat op 6, dus het is half'}. Kijk dan naar de kleine wijzer.`
});
L({id:'M01.geld',niv:1,dom:'M',sub:'tijd',naam:'Geld tellen tot 20 euro',
  uitleg:'Begin met het grootste geld. Tel dan de rest erbij: 10, 15, 17, 18.',
  gen(r){ let l; do{ l=Array.from({length:r.int(2,4)},()=>r.pick([1,2,5,10])).sort((a,b)=>b-a) }while(l.reduce((a,b)=>a+b,0)>20); return {l,k:kind(r)} },
  vraag:v=>`${v.k} heeft dit geld in de spaarpot. Hoeveel euro is dat samen?`,
  fig:v=>FIG.munten(v.l),
  antw:v=>v.l.reduce((a,b)=>a+b,0), eenheid:'€',
  stappen:v=>v.l.map((x,i)=>st(`${i?'+ € '+x:'€ '+x} → € ${v.l.slice(0,i+1).reduce((a,b)=>a+b,0)}`,v.l.slice(0,i+1).reduce((a,b)=>a+b,0))),
  fouten:v=>[[v.l.length,'Je telde de munten en briefjes. Kijk wat er op staat.'],[v.l.reduce((a,b)=>a+b,0)-v.l[v.l.length-1],'Je vergat er één.']],
  anders:v=>`Wijs ze één voor één aan en tel door: ${v.l.map((x,i)=>v.l.slice(0,i+1).reduce((a,b)=>a+b,0)).join(', ')}.`
});
L({id:'B01.patroon',niv:1,dom:'B',sub:'formules',naam:'Rijtjes en patronen',
  uitleg:'Kijk hoe je van het ene getal naar het volgende komt. Komt er steeds hetzelfde bij? Doe dat dan nog een keer.',
  gen(r){ const s=r.pick([1,2,2,5,10]),a=r.int(0,10),op=r.ja(.75)?1:-1; const b=op>0?a:a+6*s; return {s,a:b,op} },
  vraag:v=>`Welk getal komt hierna? ${[0,1,2,3].map(i=>v.a+v.op*i*v.s).join(' · ')} · …`,
  antw:v=>v.a+v.op*4*v.s,
  stappen:v=>[st(`Steeds ${v.op>0?'+':'−'} ${v.s}`),st(`${v.a+v.op*3*v.s} ${v.op>0?'+':'−'} ${v.s} = ${v.a+v.op*4*v.s}`,v.a+v.op*4*v.s)],
  fouten:v=>[[v.a+v.op*3*v.s+v.op,'Je deed er 1 bij. Kijk hoe groot de sprong steeds is.'],[v.a+v.op*5*v.s,'Je sloeg er één over.'],[v.a+v.op*3*v.s-v.op*v.s,'Verkeerde kant op.']],
  anders:v=>`Zet boogjes tussen de getallen en schrijf de sprong erboven: ${v.op>0?'+':'−'}${v.s}. Maak nog één boogje.`
});
L({id:'B01.turven',niv:1,dom:'B',sub:'tabellen',naam:'Turven en een tabel lezen',
  uitleg:'Bij turven zet je voor elk ding een streepje. Vier streepjes en een streep erdoor is 5.',
  gen(r){ const d=r.shuffle(DIEREN).slice(0,3).map(x=>[x[1],r.int(2,12)]); return {d,i:r.int(0,2),t:r.pick(['hoeveel','samen'])} },
  vraag:v=>v.t==='hoeveel'?`In de kinderboerderij tellen de kinderen de dieren. Hoeveel ${v.d[v.i][0]} zijn er?`:`Hoeveel dieren zijn er samen?`,
  fig:v=>`<table class="vtab"><tbody>${v.d.map(x=>`<tr><th>${esc(x[0])}</th><td style="text-align:left;letter-spacing:2px;font-weight:700">${'𝍸 '.repeat(Math.floor(x[1]/5))}${'|'.repeat(x[1]%5)}</td></tr>`).join('')}</tbody></table>`,
  antw:v=>v.t==='hoeveel'?v.d[v.i][1]:v.d.reduce((a,x)=>a+x[1],0),
  stappen:v=>v.t==='hoeveel'?[st(`Bossen van 5: ${Math.floor(v.d[v.i][1]/5)}, losse streepjes: ${v.d[v.i][1]%5}`),st(`${v.d[v.i][1]}`,v.d[v.i][1])]:[st(v.d.map(x=>x[1]).join(' + ')),st(`= ${v.d.reduce((a,x)=>a+x[1],0)}`,v.d.reduce((a,x)=>a+x[1],0))],
  fouten:v=>[[v.t==='hoeveel'?Math.floor(v.d[v.i][1]/5)+v.d[v.i][1]%5:v.d[v.i][1],v.t==='hoeveel'?'Een bosje met een streep erdoor is 5, niet 1.':'Je moet alle dieren optellen.']],
  anders:v=>`Tel eerst de bosjes: 5, 10, … Tel daarna de losse streepjes erbij.`
});

// ================= NIVEAU 2 (tafels, getallen tot 1000) =================
L({id:'G02.tafels',niv:2,dom:'G',sub:'bewerkingen',naam:'De tafels van 1 tot en met 10',
  uitleg:'Keer is herhaald optellen: 4 × 5 = 5 + 5 + 5 + 5. Ken je 5 × 5, dan weet je 6 × 5 ook: er komt er één groepje bij.',
  gen(r){ const a=r.int(2,10),b=r.pick([2,3,4,5,10,r.int(2,10)]); const [e,m,i]=r.pick(SNOEP); return {a,b,m,i} },
  vraag:v=>`Er zijn ${v.a} zakjes. In elk zakje zitten ${v.b} ${v.m}. Hoeveel ${v.m} zijn het samen?`,
  fig:v=>v.a<=5&&v.b<=6?FIG.groepjes(v.a,v.b,v.i):'',
  antw:v=>v.a*v.b,
  stappen:v=>[st(`${v.a} × ${v.b}`),st(`= ${v.a*v.b}`,v.a*v.b)],
  fouten:v=>[[v.a+v.b,'Je telde op. Er zijn '+v.a+' groepjes van '+v.b+': dat is keer.'],[(v.a-1)*v.b,'Je bent één groepje vergeten.'],[v.a*v.b+v.b,'Eén groepje te veel.']],
  anders:v=>`Tel met sprongen van ${v.b}: ${Array.from({length:v.a},(_,i)=>(i+1)*v.b).join(', ')}.`
});
L({id:'G02.tot100',niv:2,dom:'G',sub:'bewerkingen',naam:'Plus en min tot 100',
  uitleg:'Rijgen: eerst de tientallen, dan de eenheden. 47 + 25 = 47 + 20 + 5 = 67 + 5 = 72.',
  gen(r){ const op=r.ja()?'+':'−'; let a,b; if(op==='+'){ a=r.int(15,75); b=r.int(12,99-a) } else { a=r.int(40,99); b=r.int(12,a-10) } return {op,a,b,c:r.int(0,3)} },
  vraag:v=>v.op==='+'?[`Je hebt al ${v.a} bladzijden van je boek gelezen. Vandaag lees je er ${v.b}. Hoeveel bladzijden heb je dan gelezen?`,`Je hebt ${v.a} punten bij een spel. Je krijgt er ${v.b} bij. Hoeveel punten heb je nu?`,`Je zwemt ${v.a} meter. Daarna zwem je nog ${v.b} meter. Hoeveel meter zwem je samen?`,`Je hebt ${v.a} plaatjes in je album. Je krijgt er ${v.b} bij. Hoeveel plaatjes heb je nu?`][v.c]:[`Je boek heeft ${v.a} bladzijden. Je hebt er ${v.b} gelezen. Hoeveel bladzijden moet je nog lezen?`,`Je hebt ${v.a} punten bij een spel. Je verliest er ${v.b}. Hoeveel punten heb je nog?`,`Je moet ${v.a} meter zwemmen. Je hebt al ${v.b} meter gezwommen. Hoeveel meter moet je nog?`,`Je hebt ${v.a} plaatjes. Je geeft er ${v.b} weg. Hoeveel plaatjes heb je nog?`][v.c],
  antw:v=>v.op==='+'?v.a+v.b:v.a-v.b,
  stappen:v=>{ const t=Math.floor(v.b/10)*10,e=v.b%10,z=v.op==='+'?v.a+t:v.a-t,w=v.op==='+'?v.a+v.b:v.a-v.b; return [st(`${v.a} ${v.op} ${t} = ${z}`,z),st(`${z} ${v.op} ${e} = ${w}`,w)] },
  fouten:v=>[[v.op==='+'?v.a+v.b-10:v.a-v.b+10,'Let op bij het overschrijden van een tiental.'],[v.op==='+'?v.a-v.b:v.a+v.b,v.op==='+'?'Er komen er bij: plus.':'Er gaan er af: min.']],
  anders:v=>({tekst:`Spring op de lege getallenlijn: eerst ${Math.floor(v.b/10)*10}, dan ${v.b%10}.`,svg:FIG.lijn(Math.floor(Math.min(v.a,v.op==='+'?v.a:v.a-v.b)/10)*10,Math.ceil(Math.max(v.a,v.op==='+'?v.a+v.b:v.a)/10)*10,10,[{x:v.a,label:String(v.a)},{x:v.op==='+'?v.a+v.b:v.a-v.b,label:'?',k:'b'}])})
});
L({id:'G02.tot1000',niv:2,dom:'G',sub:'getalbegrip',naam:'Getallen tot 1000: honderdtallen, tientallen, eenheden',
  uitleg:'Een plak is 100, een staaf is 10, een blokje is 1. 3 plakken, 4 staven en 2 blokjes = 342.',
  gen(r){ return {h:r.int(1,4),t:r.int(0,9),e:r.int(0,9)} },
  vraag:v=>`Welk getal zie je? (Een plak is 100, een staaf is 10, een blokje is 1.)`,
  fig:v=>FIG.blokjes(v.h,v.t,v.e),
  antw:v=>100*v.h+10*v.t+v.e,
  stappen:v=>[st(`${v.h} × 100 = ${100*v.h}`,100*v.h),st(`${v.t} × 10 = ${10*v.t}`,10*v.t),st(`${100*v.h} + ${10*v.t} + ${v.e} = ${100*v.h+10*v.t+v.e}`,100*v.h+10*v.t+v.e)],
  fouten:v=>[[v.h+v.t+v.e,'Je telde de stukken. Een plak is 100 en een staaf is 10.'],[100*v.h+v.t+10*v.e,'Je verwisselde de staven en de blokjes.']],
  anders:v=>`Schrijf in een tabel: H | T | E → ${v.h} | ${v.t} | ${v.e}. Lees het getal van links naar rechts.`
});
L({id:'V02.keerverdelen',niv:2,dom:'V',sub:'vtabel',naam:'Verdelen met de tafels',
  uitleg:'Delen is het omgekeerde van keer. 24 : 4 = ? Denk: 4 × ? = 24. Dat is 6.',
  gen(r){ const g=r.int(2,10),n=r.int(2,10); return {g,n,tot:g*n,c:r.pick([['stoelen','rijen','in elke rij'],['kinderen','teams','in elk team'],['plantjes','bakken','in elke bak'],['eieren','doosjes','in elk doosje']])} },
  vraag:v=>`Er zijn ${v.tot} ${v.c[0]}. Ze worden eerlijk verdeeld over ${v.g} ${v.c[1]}. Hoeveel ${v.c[0]} komen er ${v.c[2]}?`,
  antw:v=>v.n,
  tabel:v=>({kop:[v.c[1],v.c[0]],rijen:[[1,v.n],[v.g,v.tot]],leeg:[[0,1]]}),
  stappen:v=>[st(`${v.tot} : ${v.g} = ?`),st(`${v.g} × ${v.n} = ${v.tot}`,v.n)],
  fouten:v=>[[v.tot-v.g,'Je trok af. Je moet verdelen: delen.'],[v.tot*v.g,'Je deed keer. Verdelen is delen.'],[v.n+1,'Controleer: '+v.g+' × '+(v.n+1)+' is meer dan '+v.tot+'.']],
  anders:v=>`Welke tafel van ${v.g} geeft ${v.tot}? Tel met sprongen van ${v.g} tot ${v.tot} en tel hoeveel sprongen je maakt.`
});
L({id:'V02.prijs',niv:2,dom:'V',sub:'vtabel',naam:'Hoeveel kost het samen?',
  uitleg:'Weet je wat één ding kost, dan doe je keer het aantal. Een tabel helpt: 1 → 3 euro, 4 → 12 euro.',
  gen(r){ const p=r.int(2,9),n=r.int(2,6); return {p,n,d:r.pick(['ijsje','kaartje voor de kinderboerderij','ballon','stickervel'])} },
  vraag:v=>`Eén ${v.d} kost € ${v.p}. Je koopt er ${v.n}. Hoeveel euro betaal je?`,
  antw:v=>v.p*v.n, eenheid:'€',
  tabel:v=>({kop:['aantal','euro'],rijen:[[1,v.p],[v.n,v.p*v.n]],leeg:[[1,1]]}),
  stappen:v=>[st(`1 kost € ${v.p}`,v.p),st(`${v.n} × ${v.p} = ${v.p*v.n}`,v.p*v.n)],
  fouten:v=>[[v.p+v.n,'Je telde op. Je koopt '+v.n+' keer iets van € '+v.p+'.'],[v.p*(v.n-1),'Je bent er één vergeten.']],
  anders:v=>`Tel door met € ${v.p} per stuk: ${Array.from({length:v.n},(_,i)=>(i+1)*v.p).join(', ')}.`
});
L({id:'M02.klok',niv:2,dom:'M',sub:'tijd',naam:'Klokkijken: kwartieren',
  uitleg:'Op de 3 is het kwart over, op de 6 half, op de 9 kwart voor het volgende uur.',
  gen(r){ return {u:r.int(1,12),m:r.pick([0,15,30,45])} },
  vraag:v=>`Hoe laat is het op de klok?`,
  fig:v=>FIG.klok(v.u,v.m),
  opties:v=>{ const goed=uurTekst(v.u,v.m); const f=[[uurTekst(v.u,(v.m+30)%60),'Kijk precies waar de grote wijzer staat.'],[v.m===45?'kwart voor '+v.u:v.m===30?'half '+v.u:uurTekst(v.u+1,v.m),'Bij kwart voor en half kijk je naar het volgende uur.'],[uurTekst(v.u,v.m===15?45:15),'Kwart over is op de 3, kwart voor op de 9.'],[uurTekst(v.u+1,0),'De grote wijzer staat niet op de 12.']];
    const u=[]; f.forEach(x=>{ if(x[0]!==goed&&!u.some(y=>y[0]===x[0])) u.push(x) }); return [[goed,true]].concat(u.slice(0,3).map(x=>[x[0],false,x[1]])) },
  anders:v=>`Verdeel de klok in vier stukken, zoals een taart. De grote wijzer staat op ${v.m===0?'de 12: heel uur':v.m===15?'de 3: kwart over':v.m===30?'de 6: half':'de 9: kwart voor'}.`
});
L({id:'M02.meten',niv:2,dom:'M',sub:'eenheden',naam:'Meten met de liniaal: centimeters',
  uitleg:'Leg het begin van het ding precies bij de 0 van de liniaal. Lees af waar het eindigt.',
  gen(r){ return {a:r.int(0,4),l:r.int(3,12),d:r.pick(['potlood','gum','sleutel','schelp','veer'])} },
  vraag:v=>v.a?`${v.d==='potlood'?'Het':'De'} ${v.d} ligt van ${v.a} cm tot ${v.a+v.l} cm op de liniaal. Hoe lang is ${v.d==='potlood'?'het':'hij'}?`:`Hoe lang is ${v.d==='potlood'?'het':'de'} ${v.d}? ${v.d==='potlood'?'Het':'Hij'} ligt van 0 tot ${v.l} cm.`,
  fig:v=>FIG.lijn(0,16,1,[{x:v.a,label:'begin'},{x:v.a+v.l,label:'eind',k:'b'}],2),
  antw:v=>v.l, eenheid:'cm',
  stappen:v=>[st(`Eind ${v.a+v.l}, begin ${v.a}`),st(`${v.a+v.l} − ${v.a} = ${v.l}`,v.l)],
  fouten:v=>[[v.a+v.l,'Dat is waar het eindigt. Het begint niet bij 0.'],[v.l+1,'Je telde de streepjes in plaats van de stukjes ertussen.']],
  anders:v=>`Tel de stukjes tussen begin en eind, niet de streepjes. Van ${v.a} naar ${v.a+v.l} zijn ${v.l} stukjes.`
});
L({id:'M02.wisselgeld',niv:2,dom:'M',sub:'tijd',naam:'Betalen en wisselgeld',
  uitleg:'Wisselgeld: hoeveel krijg je terug? Tel door van de prijs naar het bedrag dat je gaf.',
  gen(r){ const g=r.pick([5,10,20]); const p=r.int(1,g-1); return {g,p,d:r.pick(['een boek','een bal','een knuffel','een puzzel','een springtouw'])} },
  vraag:v=>`Je koopt ${v.d} van € ${v.p}. Je betaalt met een briefje van € ${v.g}. Hoeveel euro krijg je terug?`,
  fig:v=>FIG.munten([v.g]),
  antw:v=>v.g-v.p, eenheid:'€',
  stappen:v=>[st(`Van € ${v.p} naar € ${v.g}`),st(`${v.g} − ${v.p} = ${v.g-v.p}`,v.g-v.p)],
  fouten:v=>[[v.g+v.p,'Je telde op. Je krijgt geld terug: dat is minder.'],[v.p,'Dat is de prijs.']],
  anders:v=>`Tel door zoals in de winkel: € ${v.p} … tot € ${v.g}. Hoeveel euro heb je erbij geteld?`
});
L({id:'B02.tabel',niv:2,dom:'B',sub:'tabellen',naam:'Een tabel aflezen',
  uitleg:'Zoek eerst de goede rij, dan de goede kolom. Waar ze elkaar raken, staat het antwoord.',
  gen(r){ const dagen=['ma','di','wo','do','vr']; const w=dagen.map(()=>r.int(3,25)); if(new Set(w).size<2) w[0]++; let i=r.int(0,4),j; do{ j=r.int(0,4) }while(j===i||w[i]===w[j]); return {dagen,w,i,j,t:r.pick(['dag','verschil'])} },
  vraag:v=>v.t==='dag'?`De tabel laat zien hoeveel kinderen er elke dag zwemmen. Hoeveel kinderen zwemmen er op ${({ma:'maandag',di:'dinsdag',wo:'woensdag',do:'donderdag',vr:'vrijdag'})[v.dagen[v.i]]}?`:`Hoeveel kinderen zwemmen er op ${({ma:'maandag',di:'dinsdag',wo:'woensdag',do:'donderdag',vr:'vrijdag'})[v.dagen[v.i]]} meer of minder dan op ${({ma:'maandag',di:'dinsdag',wo:'woensdag',do:'donderdag',vr:'vrijdag'})[v.dagen[v.j]]}? Geef het verschil.`,
  fig:v=>vtabelHtml(['dag','kinderen'],v.dagen.map((d,i)=>[d,v.w[i]])),
  antw:v=>v.t==='dag'?v.w[v.i]:Math.abs(v.w[v.i]-v.w[v.j]),
  stappen:v=>v.t==='dag'?[st(`Kolom ${v.dagen[v.i]}`),st(`${v.w[v.i]} kinderen`,v.w[v.i])]:[st(`${v.dagen[v.i]}: ${v.w[v.i]}, ${v.dagen[v.j]}: ${v.w[v.j]}`),st(`Verschil: ${Math.abs(v.w[v.i]-v.w[v.j])}`,Math.abs(v.w[v.i]-v.w[v.j]))],
  fouten:v=>v.t==='dag'?[[v.w[(v.i+1)%5],'Je keek een dag te ver.']]:[[v.w[v.i]+v.w[v.j],'Je telde op. Verschil is aftrekken.']],
  anders:v=>`Leg je vinger op de dag en ga recht naar beneden naar het getal.`
});
L({id:'B02.patroon',niv:2,dom:'B',sub:'formules',naam:'Getallenrijen met sprongen',
  uitleg:'Zoek de sprong tussen twee getallen. Soms is het steeds + 3, soms steeds × 2.',
  gen(r){ const t=r.pick(['plus','plus','keer']); if(t==='keer') return {t,a:r.pick([1,2,3,5]),s:2}; return {t,a:r.int(1,30),s:r.pick([3,4,5,10,25])} },
  vraag:v=>`Welk getal komt hierna? ${[0,1,2,3].map(i=>v.t==='keer'?v.a*2**i:v.a+i*v.s).join(' · ')} · …`,
  antw:v=>v.t==='keer'?v.a*16:v.a+4*v.s,
  stappen:v=>[st(v.t==='keer'?'Steeds × 2 (verdubbelen)':`Steeds + ${v.s}`),st(`${v.t==='keer'?v.a*8+' × 2':(v.a+3*v.s)+' + '+v.s} = ${v.t==='keer'?v.a*16:v.a+4*v.s}`,v.t==='keer'?v.a*16:v.a+4*v.s)],
  fouten:v=>v.t==='keer'?[[v.a*8+v.a*4,'De sprongen worden steeds groter: het is steeds × 2.'],[v.a*8+2,'Er komt niet steeds 2 bij, het wordt steeds het dubbele.']]:[[v.a+3*v.s+1,'De sprong is '+v.s+', niet 1.'],[v.a+5*v.s,'Je sloeg er één over.']],
  anders:v=>`Schrijf onder elk paar getallen het verschil. Is dat steeds hetzelfde? Dan is het plus. Wordt het steeds groter? Kijk dan of het steeds het dubbele is.`
});

// ================= NIVEAU 3 (cijferen, delen, eerste breuken) =================
L({id:'G03.cijferen',niv:3,dom:'G',sub:'bewerkingen',naam:'Optellen en aftrekken onder elkaar',
  uitleg:'Zet de getallen precies onder elkaar: eenheden onder eenheden. Begin rechts. Wordt het 10 of meer, onthoud dan 1 bij de volgende kolom.',
  gen(r){ const op=r.ja()?'+':'−'; let a,b; if(op==='+'){ a=r.int(120,650); b=r.int(105,980-a) } else { a=r.int(300,999); b=r.int(105,a-50) } return {op,a,b} },
  vraag:v=>`Reken uit: ${v.a} ${v.op} ${v.b}`,
  antw:v=>v.op==='+'?v.a+v.b:v.a-v.b,
  stappen:v=>{ const w=v.op==='+'?v.a+v.b:v.a-v.b; return [st(`Eenheden: ${v.a%10} ${v.op} ${v.b%10}`),st(`Tientallen en honderdtallen daarna`),st(`${v.a} ${v.op} ${v.b} = ${w}`,w)] },
  fouten:v=>v.op==='+'?[[v.a+v.b-10,'Je vergat een 1 te onthouden.'],[v.a+v.b-100,'Je vergat een 1 te onthouden bij de honderdtallen.']]:[[Math.abs(v.a-v.b)+10,'Bij lenen wordt de kolom ernaast 1 minder.'],[kolomfout(v.a,v.b),'Je trok per kolom klein van groot af. Je moet lenen.']],
  anders:v=>`Je kunt ook rijgen: ${v.a} ${v.op} ${Math.floor(v.b/100)*100} = ${v.op==='+'?v.a+Math.floor(v.b/100)*100:v.a-Math.floor(v.b/100)*100}, dan de tientallen, dan de eenheden.`
});
L({id:'G03.keer',niv:3,dom:'G',sub:'bewerkingen',naam:'Keer met grotere getallen',
  uitleg:'Splits het grote getal: 6 × 23 = 6 × 20 + 6 × 3 = 120 + 18 = 138.',
  gen(r){ return {a:r.int(3,9),b:r.int(12,49),c:r.pick([['rijen van','stoelen in de aula'],['dozen met elk','potloden'],['weken met elk','minuten zwemles'],['bussen met elk','kinderen']])} },
  vraag:v=>`Er zijn ${v.a} ${v.c[0]} ${v.b} ${v.c[1].split(' ')[0]}. Hoeveel ${v.c[1].split(' ')[0]} zijn dat samen?`,
  antw:v=>v.a*v.b,
  stappen:v=>[st(`${v.a} × ${Math.floor(v.b/10)*10} = ${v.a*Math.floor(v.b/10)*10}`,v.a*Math.floor(v.b/10)*10),st(`${v.a} × ${v.b%10} = ${v.a*(v.b%10)}`,v.a*(v.b%10)),st(`Samen ${v.a*v.b}`,v.a*v.b)],
  fouten:v=>[[v.a*Math.floor(v.b/10)*10+v.b%10,'Je vergat de eenheden ook keer '+v.a+' te doen.'],[v.a+v.b,'Je telde op. Het is '+v.a+' keer '+v.b+'.']],
  anders:v=>({tekst:`Teken een rechthoek van ${v.a} bij ${v.b}, gesplitst in ${Math.floor(v.b/10)*10} en ${v.b%10}.`,svg:FIG.balk([{w:Math.floor(v.b/10)*10,label:`${v.a} × ${Math.floor(v.b/10)*10}`},{w:Math.max(3,v.b%10),label:`${v.a} × ${v.b%10}`}])})
});
L({id:'G03.rest',niv:3,dom:'G',sub:'bewerkingen',naam:'Delen met rest',
  uitleg:'Bij delen blijft er soms iets over. 23 : 5 = 4, rest 3, want 4 × 5 = 20 en er blijven 3 over.',
  gen(r){ const d=r.int(3,8),q=r.int(3,9),rest=r.int(1,d-1); return {d,q,rest,n:d*q+rest,c:r.pick(['knikkers','stickers','kaarten'])} },
  vraag:v=>`Je verdeelt ${v.n} ${v.c} eerlijk over ${v.d} kinderen. Hoeveel ${v.c} blijven er over?`,
  antw:v=>v.rest,
  stappen:v=>[st(`${v.d} × ${v.q} = ${v.d*v.q}`,v.d*v.q),st(`${v.n} − ${v.d*v.q} = ${v.rest}`,v.rest)],
  fouten:v=>[[v.q,'Dat is hoeveel ieder kind krijgt. De vraag is wat er overblijft.'],[v.rest+v.d,'Daar kan nog ieder kind er één van krijgen.']],
  anders:v=>`Welke tafel van ${v.d} komt het dichtst onder ${v.n}? ${v.d} × ${v.q} = ${v.d*v.q}. Wat is het verschil met ${v.n}?`
});
L({id:'G03.breuk',niv:3,dom:'G',sub:'breuken',naam:'Breuken: de helft, een kwart, een derde',
  uitleg:'Een breuk is een stuk van iets heels. Bij 1/4 verdeel je het geheel in 4 gelijke stukken en neem je er 1.',
  gen(r){ const [t,n]=r.pick([[1,2],[1,4],[3,4],[1,3],[2,3],[1,5],[2,5],[1,8],[3,8]]); return {t,n} },
  vraag:v=>`Welk deel van de strook is gekleurd?`,
  fig:v=>FIG.strook(v.t,v.n),
  opties:v=>{ const goed=`${v.t}/${v.n}`; const f=[[`${v.t}/${v.n-v.t}`,'Je vergeleek gekleurd met niet-gekleurd. De noemer is het aantal stukken in totaal.'],[`${v.n-v.t}/${v.n}`,'Dat is het deel dat níet gekleurd is.'],[`${v.n}/${v.t}`,'Teller en noemer zijn omgedraaid.'],[`1/${v.n}`,'Er zijn meer stukken gekleurd.']];
    const u=[]; f.forEach(x=>{ if(x[0]!==goed&&!u.some(y=>y[0]===x[0])) u.push(x) }); return [[goed,true]].concat(u.slice(0,3).map(x=>[x[0],false,x[1]])) },
  anders:v=>`Tel eerst alle stukken: ${v.n}. Dat komt onder de streep. Tel dan de gekleurde stukken: ${v.t}. Dat komt boven de streep.`
});
L({id:'V03.tabel',niv:3,dom:'V',sub:'vtabel',naam:'Verhoudingstabel: hoeveel voor zoveel?',
  uitleg:'In een verhoudingstabel doe je boven en onder hetzelfde. Keer 2 boven? Dan ook keer 2 onder.',
  gen(r){ const a=r.int(2,5),p=r.int(2,8),f=r.int(2,5); return {a,p,f,b:a*f,d:r.pick(['zakjes chips','pakjes drinken','vellen stickers','zakjes zaadjes'])} },
  vraag:v=>`${v.a} ${v.d} kosten samen € ${v.a*v.p}. Hoeveel kosten ${v.b} ${v.d}?`,
  antw:v=>v.b*v.p, eenheid:'€',
  tabel:v=>({kop:['aantal','euro'],rijen:[[v.a,v.a*v.p],[v.b,v.b*v.p]],leeg:[[1,1]]}),
  stappen:v=>[st(`${v.a} → € ${v.a*v.p}`),st(`× ${v.f}: ${v.b} → ${v.f} × ${v.a*v.p}`),st(`= € ${v.b*v.p}`,v.b*v.p)],
  fouten:v=>[[v.a*v.p+(v.b-v.a),'Je telde het verschil in aantal erbij. In een verhoudingstabel doe je keer.'],[v.a*v.p*v.b,'Je deed keer '+v.b+' in plaats van keer '+v.f+'.']],
  anders:v=>`Reken eerst uit wat 1 kost: € ${v.a*v.p} : ${v.a} = € ${v.p}. Doe dan keer ${v.b}.`
});
L({id:'V03.recept',niv:3,dom:'V',sub:'vtabel',naam:'Een recept voor meer kinderen',
  uitleg:'Maak je een recept voor twee keer zoveel kinderen, dan heb je van alles twee keer zoveel nodig.',
  gen(r){ const k=r.pick([2,4]),f=r.pick([2,3]); const [d,h,e]=r.pick([['eieren',r.int(2,4),''],['bloem',r.pick([100,150,200,250]),'gram'],['melk',r.pick([200,250,300]),'ml'],['suiker',r.pick([50,75,100]),'gram']]); return {k,f,d,h,e} },
  vraag:v=>`Voor pannenkoeken voor ${v.k} kinderen heb je ${v.h}${v.e?' '+v.e:''} ${v.d} nodig. Hoeveel${v.e?' '+v.e:''} ${v.d} heb je nodig voor ${v.k*v.f} kinderen?`,
  antw:v=>v.h*v.f, eenheid:v=>v.e,
  tabel:v=>({kop:['kinderen',v.d],rijen:[[v.k,v.h],[v.k*v.f,v.h*v.f]],leeg:[[1,1]]}),
  stappen:v=>[st(`${v.k*v.f} kinderen is ${v.f} keer zoveel als ${v.k}`),st(`${v.f} × ${v.h} = ${v.h*v.f}`,v.h*v.f)],
  fouten:v=>[[v.h+v.k*(v.f-1),'Je telde het aantal extra kinderen erbij. Alles wordt '+v.f+' keer zoveel.'],[v.h*v.k*v.f,'Je deed keer het aantal kinderen. Het is maar '+v.f+' keer zoveel.']],
  anders:v=>`Doe het recept ${v.f} keer: ${Array.from({length:v.f},()=>v.h).join(' + ')} = ${v.h*v.f}.`
});
L({id:'M03.omtrek',niv:3,dom:'M',sub:'oppervlak',naam:'Omtrek en oppervlakte in hokjes',
  uitleg:'Omtrek: hoe lang is de rand eromheen? Oppervlakte: hoeveel hokjes passen erin?',
  gen(r){ return {b:r.int(2,8),h:r.int(2,6),t:r.pick(['omtrek','opp']),d:r.pick(['moestuintje','zandbak','vloerkleed','zwembadje'])} },
  vraag:v=>{ const L=v.d==='zandbak'?'De':'Het'; return v.t==='omtrek'?`${L} ${v.d} is ${v.b} hokjes lang en ${v.h} hokjes breed. Elk hokje is 1 meter. Hoeveel meter hek moet er rondom?`:`${L} ${v.d} is ${v.b} hokjes lang en ${v.h} hokjes breed. Hoeveel hokjes is dat?` },
  fig:v=>FIG.hokjes(v.b,v.h),
  antw:v=>v.t==='omtrek'?2*(v.b+v.h):v.b*v.h, eenheid:v=>v.t==='omtrek'?'m':'hokjes',
  stappen:v=>v.t==='omtrek'?[st(`${v.b} + ${v.h} + ${v.b} + ${v.h}`),st(`= ${2*(v.b+v.h)}`,2*(v.b+v.h))]:[st(`${v.h} rijen van ${v.b}`),st(`${v.h} × ${v.b} = ${v.b*v.h}`,v.b*v.h)],
  fouten:v=>v.t==='omtrek'?[[v.b*v.h,'Dat is de oppervlakte (de hokjes erin). Het hek gaat langs de rand.'],[v.b+v.h,'Je deed maar twee kanten. Er zijn vier kanten.']]:[[2*(v.b+v.h),'Dat is de rand eromheen. Tel de hokjes erin.'],[v.b+v.h,'Je telde op. Het zijn '+v.h+' rijen van '+v.b+'.']],
  anders:v=>v.t==='omtrek'?`Loop met je vinger langs de rand en tel elk stukje: boven ${v.b}, rechts ${v.h}, onder ${v.b}, links ${v.h}.`:`Tel één rij: ${v.b} hokjes. Er zijn ${v.h} rijen.`
});
L({id:'M03.tijdsduur',niv:3,dom:'M',sub:'tijd',naam:'Hoe lang duurt het?',
  uitleg:'Tel eerst door naar het hele uur, dan de hele uren, dan de rest. Een uur is 60 minuten.',
  gen(r){ const s=r.int(8,16)*60+r.pick([0,15,30,45]); const d=r.pick([30,45,60,75,90,105,120]); const [c1,c2]=r.pick([['De zwemles begint om','is afgelopen om'],['De film begint om','is afgelopen om'],['De voetbaltraining begint om','is klaar om'],['Het feestje begint om','is afgelopen om']]); return {s,d,c1,c2} },
  vraag:v=>`${v.c1} ${tijdStr(v.s)} en ${v.c2} ${tijdStr(v.s+v.d)}. Hoeveel minuten duurt het?`,
  antw:v=>v.d, eenheid:'min',
  stappen:v=>[st(`Van ${tijdStr(v.s)} tot ${tijdStr(v.s+v.d)}`),st(`${Math.floor(v.d/60)} uur en ${v.d%60} minuten`),st(`= ${v.d} minuten`,v.d)],
  fouten:v=>[[Math.floor(v.d/60)*100+v.d%60,'Een uur is 60 minuten, niet 100.'],[v.d%60||60,'Je vergat de hele uren.']],
  anders:v=>({tekst:'Spring op de tijdlijn in stappen van een kwartier.',svg:FIG.lijn(v.s,v.s+v.d,15,[{x:v.s,label:tijdStr(v.s)},{x:v.s+v.d,label:tijdStr(v.s+v.d),k:'b'}])})
});
L({id:'B03.staaf',niv:3,dom:'B',sub:'grafieken',naam:'Een staafgrafiek lezen',
  uitleg:'Kijk eerst hoeveel één streepje op de as waard is. Lees dan af tot waar de staaf komt.',
  gen(r){ const d=r.shuffle(['hond','kat','konijn','vis','cavia']).slice(0,4); const w=d.map(()=>r.int(1,10)); if(new Set(w).size<2) w[0]=w[0]%10+1; let i=r.int(0,3),j; do{j=r.int(0,3)}while(j===i||w[j]===w[i]); return {d,w,i,j,t:r.pick(['een','verschil'])} },
  vraag:v=>v.t==='een'?`De kinderen van een klas vertellen welk huisdier ze hebben. Hoeveel kinderen hebben een ${v.d[v.i]}?`:`Hoeveel kinderen hebben een ${v.d[v.i]} meer of minder dan een ${v.d[v.j]}? Geef het verschil.`,
  fig:v=>FIG.staaf(v.d,v.w,{ymax:12,ys:2,yl:'aantal kinderen'}),
  antw:v=>v.t==='een'?v.w[v.i]:Math.abs(v.w[v.i]-v.w[v.j]),
  stappen:v=>v.t==='een'?[st(`De staaf van ${v.d[v.i]} komt tot ${v.w[v.i]}`,v.w[v.i])]:[st(`${v.d[v.i]}: ${v.w[v.i]}, ${v.d[v.j]}: ${v.w[v.j]}`),st(`Verschil ${Math.abs(v.w[v.i]-v.w[v.j])}`,Math.abs(v.w[v.i]-v.w[v.j]))],
  fouten:v=>v.t==='een'?[[Math.ceil(v.w[v.i]/2),'Je telde de streepjes. Elk streepje is 2 kinderen.']]:[[v.w[v.i]+v.w[v.j],'Je telde op. Verschil is aftrekken.']],
  anders:v=>`Leg een liniaal plat tegen de bovenkant van de staaf en kijk welk getal hij raakt.`
});
L({id:'B03.rooster',niv:3,dom:'B',sub:'tabellen',naam:'Een rooster of dienstregeling lezen',
  uitleg:'Zoek de goede regel en de goede kolom. Bij tijden reken je met 60 minuten in een uur.',
  gen(r){ const s=r.int(8,15)*60+r.pick([0,10,20,30]); const st0=[0,r.int(4,8)]; st0.push(st0[1]+r.int(5,9)); st0.push(st0[2]+r.int(4,8)); return {s,st:st0,i:r.int(1,3)} },
  vraag:v=>`De bus vertrekt om ${tijdStr(v.s)} bij school. Kijk in de tabel. Hoeveel minuten doet de bus over de rit van school naar ${['school','de bieb','het zwembad','de speeltuin'][v.i]}?`,
  fig:v=>vtabelHtml(['halte','tijd'],['school','de bieb','het zwembad','de speeltuin'].map((h,i)=>[h,tijdStr(v.s+v.st[i])])),
  antw:v=>v.st[v.i], eenheid:'min',
  stappen:v=>[st(`${tijdStr(v.s)} → ${tijdStr(v.s+v.st[v.i])}`),st(`${v.st[v.i]} minuten`,v.st[v.i])],
  fouten:v=>[[v.st[v.i]-v.st[v.i-1]||v.st[v.i]+1,'Dat is alleen het laatste stukje. De rit begint bij school.']],
  anders:v=>`Tel door op de klok van ${tijdStr(v.s)} naar ${tijdStr(v.s+v.st[v.i])}.`
});

// ================= NIVEAU 4 (op weg naar 1F) =================
L({id:'G04.groot',niv:4,dom:'G',sub:'getalbegrip',naam:'Grote getallen tot 100.000',
  uitleg:'Groepeer per drie cijfers van rechts: 45.302 = 45 duizend 302. Afronden: kijk naar het cijfer achter de plek waarop je afrondt.',
  gen(r){ const x=r.int(1200,99000); return {x,op:r.pick([100,1000]),c:r.pick(['bezoekers in de dierentuin','stappen in een week','kijkers van een filmpje','toeschouwers in het stadion'])} },
  vraag:v=>`Er waren ${nl(v.x,0)} ${v.c}. Rond af op ${v.op===100?'honderdtallen':'duizendtallen'}.`,
  antw:v=>Math.round(v.x/v.op)*v.op,
  stappen:v=>[st(`Kijk naar het cijfer achter de ${v.op===100?'honderdtallen':'duizendtallen'}`),st(`${nl(Math.round(v.x/v.op)*v.op,0)}`,Math.round(v.x/v.op)*v.op)],
  fouten:v=>[[Math.floor(v.x/v.op)*v.op===Math.round(v.x/v.op)*v.op?Math.ceil(v.x/v.op)*v.op:Math.floor(v.x/v.op)*v.op,'Bij 5 of meer rond je naar boven af, anders naar beneden.'],[Math.round(v.x/(v.op===100?1000:100))*(v.op===100?1000:100),'Kijk goed op welke plek je moet afronden.']],
  anders:v=>({tekst:'Op welk rond getal ligt hij het dichtst?',svg:FIG.lijn(Math.floor(v.x/v.op)*v.op,Math.ceil(v.x/v.op)*v.op+(v.x%v.op===0?v.op:0),v.op/10,[{x:v.x,label:nl(v.x,0)}],5)})
});
L({id:'G04.kommageld',niv:4,dom:'G',sub:'komma',naam:'Kommagetallen met geld',
  uitleg:'Bij geld staan de centen achter de komma. € 2,45 + € 1,80: tel eerst de euro\'s, dan de centen. 100 cent is 1 euro.',
  gen(r){ const a=r.int(105,895),b=r.int(55,495); return {a,b,op:r.ja()?'+':'−',c:r.pick(['een ijsje en een flesje water','een stripboek en een pen','een broodje en een appel'])} },
  vraag:v=>v.op==='+'?`Je koopt ${v.c}: € ${nl(v.a/100,2).replace(/,(\d)$/,',$10')} en € ${nl(v.b/100,2).replace(/,(\d)$/,',$10')}. Hoeveel betaal je samen?`:`Je hebt € ${nl((v.a+v.b)/100,2).replace(/,(\d)$/,',$10')}. Je geeft € ${nl(v.b/100,2).replace(/,(\d)$/,',$10')} uit. Hoeveel houd je over?`,
  antw:v=>v.op==='+'?(v.a+v.b)/100:v.a/100, eenheid:'€',
  stappen:v=>v.op==='+'?[st(`${v.a} cent + ${v.b} cent = ${v.a+v.b} cent`,v.a+v.b),st(`= € ${nl((v.a+v.b)/100,2)}`,(v.a+v.b)/100)]:[st(`${v.a+v.b} cent − ${v.b} cent = ${v.a} cent`,v.a),st(`= € ${nl(v.a/100,2)}`,v.a/100)],
  fouten:v=>v.op==='+'?[[(v.a+v.b)/10,'De komma staat verkeerd. Schat: past het bedrag?'],[Math.floor(v.a/100)+Math.floor(v.b/100)+((v.a%100+v.b%100)%100)/100,'100 cent is 1 euro: vergeet die euro niet.']]:[[(v.a+2*v.b)/100,'Je telde op. Uitgeven is aftrekken.']],
  anders:v=>`Reken in centen: € ${nl(v.a/100,2)} = ${v.a} cent. Reken uit en zet daarna de komma terug.`
});
L({id:'G04.breukvan',niv:4,dom:'G',sub:'breuken',naam:'Een breuk van een aantal',
  uitleg:'1/4 van 20: verdeel 20 in 4 gelijke groepjes. Eén groepje is 5. Bij 3/4 neem je 3 groepjes: 15.',
  gen(r){ const [t,n]=r.pick([[1,2],[1,3],[1,4],[3,4],[2,3],[1,5],[2,5],[1,10]]); const k=r.int(2,8); const [e,m]=r.pick(SNOEP); return {t,n,tot:n*k,m} },
  vraag:v=>`Er zijn ${v.tot} ${v.m}. Je krijgt ${breuk(v.t,v.n)} deel. Hoeveel ${v.m} krijg je?`,
  fig:v=>FIG.strook(v.t,v.n,`${v.tot} ${v.m} in ${v.n} gelijke stukken`),
  antw:v=>v.tot/v.n*v.t,
  stappen:v=>[st(`1 stuk: ${v.tot} : ${v.n} = ${v.tot/v.n}`,v.tot/v.n),st(`${v.t} stuk${v.t>1?'ken':''}: ${v.t} × ${v.tot/v.n} = ${v.tot/v.n*v.t}`,v.tot/v.n*v.t)],
  fouten:v=>[[v.tot/v.n,v.t>1?'Dat is 1 stuk. Je hebt er '+v.t+' nodig.':'Bijna.'],[rondaf(v.tot/v.t,1),'Je deelde door de teller. Deel door de noemer: '+v.n+' stukken.'],[v.tot-v.t,'Je trok de teller eraf.']].filter(x=>x[0]!==v.tot/v.n*v.t),
  anders:v=>`Teken ${v.n} vakjes. Verdeel de ${v.tot} ${v.m} eerlijk: ${v.tot/v.n} per vakje. Kleur ${v.t} vakje${v.t>1?'s':''}.`
});
L({id:'V04.schaal',niv:4,dom:'V',sub:'schaal',naam:'Plattegrond: 1 cm is ... meter',
  uitleg:'Op een plattegrond is alles kleiner. Staat er "1 cm is 5 m", dan is 3 cm op de kaart 3 × 5 = 15 meter echt.',
  gen(r){ return {s:r.pick([2,5,10,20,50]),cm:r.int(2,9),d:r.pick(['de speeltuin','het voetbalveld','het schoolplein','de camping'])} },
  vraag:v=>`Op de plattegrond van ${v.d} is 1 cm in het echt ${v.s} meter. De glijbaan staat ${v.cm} cm van de ingang. Hoeveel meter is dat echt?`,
  antw:v=>v.s*v.cm, eenheid:'m',
  tabel:v=>({kop:['kaart (cm)','echt (m)'],rijen:[[1,v.s],[v.cm,v.s*v.cm]],leeg:[[1,1]]}),
  stappen:v=>[st(`1 cm → ${v.s} m`),st(`${v.cm} cm → ${v.cm} × ${v.s} = ${v.s*v.cm} m`,v.s*v.cm)],
  fouten:v=>[[v.s+v.cm,'Je telde op. Elke cm is '+v.s+' meter: dat is keer.'],[v.cm,'Dat is de afstand op de kaart.']],
  anders:v=>`Zet de stapjes op een rij: ${Array.from({length:Math.min(v.cm,6)},(_,i)=>(i+1)*v.s+' m').join(', ')}${v.cm>6?' …':''}.`
});
L({id:'V04.verhouding',niv:4,dom:'V',sub:'vtabel',naam:'Verhoudingen: van 1 naar meer',
  uitleg:'Reken eerst uit hoeveel het voor 1 is. Daarna kun je het voor elk aantal uitrekenen.',
  gen(r){ const n=r.int(3,6),p=r.int(3,12),m=r.int(2,9); return {n,p,m,d:r.pick([['kaartjes voor het zwembad','euro'],['zakjes voer voor de konijnen','euro'],['rondjes in de draaimolen','muntjes']])} },
  vraag:v=>`${v.n} ${v.d[0]} kosten ${v.n*v.p} ${v.d[1]}. Hoeveel ${v.d[1]} kosten ${v.m} ${v.d[0]}?`,
  antw:v=>v.m*v.p,
  tabel:v=>({kop:['aantal',v.d[1]],rijen:[[v.n,v.n*v.p],[1,v.p],[v.m,v.m*v.p]],leeg:[[1,1],[2,1]]}),
  stappen:v=>[st(`1 kost ${v.n*v.p} : ${v.n} = ${v.p}`,v.p),st(`${v.m} kosten ${v.m} × ${v.p} = ${v.m*v.p}`,v.m*v.p)],
  fouten:v=>[[v.n*v.p+(v.m-v.n),'Je telde het verschil in aantal erbij. Reken eerst uit wat 1 kost.'],[v.n*v.p*v.m,'Je vergat eerst te delen door '+v.n+'.']],
  anders:v=>({tekst:'Maak een verhoudingstabel met 1 in het midden.',tabel:{kop:['aantal',v.d[1]],rijen:[[v.n,v.n*v.p],[1,v.p],[v.m,v.m*v.p]]}})
});
L({id:'M04.eenheden',niv:4,dom:'M',sub:'eenheden',naam:'Meter, centimeter, kilo en gram',
  uitleg:'1 meter = 100 centimeter. 1 kilogram = 1000 gram. 1 liter = 10 deciliter = 1000 milliliter.',
  gen(r){ const [a,b,f,d,lijst]=r.pick([['m','cm',100,'Een springtouw is',[2,3,4]],['kg','gram',1000,'Een zak aardappels weegt',[2,3,5]],['liter','ml',1000,'Een fles limonade is',[1,2]],['km','m',1000,'De wandeling is',[2,3,5]]]); const x=r.pick(lijst)+r.pick([0,0,0.5]); return {a,b,f,d,x} },
  vraag:v=>`${v.d} ${nl(v.x)} ${v.a}. Hoeveel ${v.b} is dat?`,
  antw:v=>v.x*v.f, eenheid:v=>v.b,
  stappen:v=>[st(`1 ${v.a} = ${v.f} ${v.b}`,v.f),st(`${nl(v.x)} × ${v.f} = ${nl(v.x*v.f)}`,v.x*v.f)],
  fouten:v=>[[v.x*(v.f===100?1000:100),'Let op: 1 '+v.a+' is '+v.f+' '+v.b+'.'],[v.x/v.f,'Je deelde. Naar een kleinere maat wordt het getal groter.']],
  anders:v=>`Een ${v.b} is klein, een ${v.a} is groot. In één ${v.a} passen ${v.f} ${v.b}. Dus het getal wordt ${v.f} keer zo groot.`
});
L({id:'M04.opp',niv:4,dom:'M',sub:'oppervlak',naam:'Oppervlakte van een rechthoek in m²',
  uitleg:'Oppervlakte = lengte × breedte. Een vierkant van 1 meter bij 1 meter is 1 m².',
  gen(r){ return {l:r.int(3,12),b:r.int(2,8),d:r.pick(['de slaapkamer','het grasveld van de speeltuin','de moestuin','het podium'])} },
  vraag:v=>`${v.d[0].toUpperCase()+v.d.slice(1)} is ${v.l} meter lang en ${v.b} meter breed. Hoeveel m² is dat?`,
  fig:v=>FIG.hokjes(v.l,v.b),
  antw:v=>v.l*v.b, eenheid:m2,
  stappen:v=>[st(`${v.l} × ${v.b}`),st(`= ${v.l*v.b} m²`,v.l*v.b)],
  fouten:v=>[[2*(v.l+v.b),'Dat is de omtrek (de rand). Oppervlakte is lengte × breedte.'],[v.l+v.b,'Je telde op. Het is lengte keer breedte.']],
  anders:v=>`Er passen ${v.b} rijen van ${v.l} vierkante meters in.`
});
L({id:'M04.liter',niv:4,dom:'M',sub:'inhoud',naam:'Liters en bekers',
  uitleg:'Hoeveel bekers kun je vullen? Zet alles in dezelfde maat (ml) en deel.',
  gen(r){ let b,l; do{ b=r.pick([100,125,200,250]); l=r.pick([1,1.5,2]) }while((l*1000)%b!==0); return {b,l} },
  vraag:v=>`Je hebt ${nl(v.l)} liter limonade. In een beker gaat ${v.b} ml. Hoeveel bekers kun je vullen?`,
  antw:v=>v.l*1000/v.b,
  stappen:v=>[st(`${nl(v.l)} liter = ${v.l*1000} ml`,v.l*1000),st(`${v.l*1000} : ${v.b} = ${v.l*1000/v.b}`,v.l*1000/v.b)],
  fouten:v=>[[v.l*100/v.b,'1 liter is 1000 ml, niet 100.'],[Math.round(v.b/v.l),'Je deelde de verkeerde kant op.']].filter(x=>Number.isFinite(x[0])),
  anders:v=>`1 liter = 1000 ml. Hoe vaak past ${v.b} in 1000? Doe dat ${nl(v.l)} keer.`
});
L({id:'B04.lijn',niv:4,dom:'B',sub:'grafieken',naam:'Een lijngrafiek aflezen',
  uitleg:'Een lijngrafiek laat zien hoe iets verandert. Zoek het tijdstip op de onderste as en ga recht omhoog naar de lijn.',
  gen(r){ const t=[8,10,12,14,16]; let w=[r.pick([14,16,18])]; for(let i=1;i<5;i++) w.push(w[i-1]+r.pick([-2,0,2,2,4])); if(new Set(w).size<2) w[4]+=2; let i=r.int(0,4),j; do{j=r.int(0,4)}while(j===i||w[i]===w[j]); return {t,w,i,j,s:r.pick(['een','verschil'])} },
  vraag:v=>v.s==='een'?`De grafiek laat de temperatuur op een zomerdag in de speeltuin zien. Hoe warm was het om ${v.t[v.i]}:00 uur?`:`Hoeveel graden scheelde het tussen ${v.t[Math.min(v.i,v.j)]}:00 en ${v.t[Math.max(v.i,v.j)]}:00?`,
  fig:v=>FIG.grafiek([{punten:v.t.map((x,k)=>[x,v.w[k]])}],{xmin:8,xmax:16,xs:2,ymin:10,ymax:Math.max(...v.w)+2,ys:2,xl:'uur',yl:'°C'}),
  antw:v=>v.s==='een'?v.w[v.i]:Math.abs(v.w[v.i]-v.w[v.j]), eenheid:'graden',
  stappen:v=>v.s==='een'?[st(`Om ${v.t[v.i]}:00 → ${v.w[v.i]} °C`,v.w[v.i])]:[st(`${v.w[v.i]} en ${v.w[v.j]}`),st(`Verschil ${Math.abs(v.w[v.i]-v.w[v.j])}`,Math.abs(v.w[v.i]-v.w[v.j]))],
  fouten:v=>v.s==='een'?[[v.w[(v.i+1)%5],'Je keek bij een ander tijdstip.']]:[[v.w[v.i]+v.w[v.j],'Het verschil is aftrekken.']],
  anders:v=>`Leg een liniaal rechtop bij het tijdstip. Waar raakt hij de lijn? Kijk dan opzij naar de getallen links.`
});
L({id:'B04.tabel',niv:4,dom:'B',sub:'tabellen',naam:'Rekenen met gegevens uit een tabel',
  uitleg:'Lees eerst de getallen die je nodig hebt. Schrijf ze op. Bedenk dan: plus, min, keer of delen?',
  gen(r){ const s=[['zwembad',r.pick([3,4,5]),'het'],['dierentuin',r.pick([12,14,15]),'de'],['bioscoop',r.pick([8,9,10]),'de'],['klimbos',r.pick([15,18,20]),'het']]; const i=r.int(0,3),n=r.int(2,5); return {s,i,n} },
  vraag:v=>`In de tabel zie je wat een kaartje voor een kind kost. Je gaat met ${v.n} kinderen naar ${v.s[v.i][2]} ${v.s[v.i][0]}. Hoeveel euro kost dat?`,
  fig:v=>vtabelHtml(['uitje','prijs per kind (€)'],v.s.map(x=>[x[0],x[1]])),
  antw:v=>v.s[v.i][1]*v.n, eenheid:'€',
  stappen:v=>[st(`${v.s[v.i][0]}: € ${v.s[v.i][1]} per kind`,v.s[v.i][1]),st(`${v.n} × ${v.s[v.i][1]} = ${v.s[v.i][1]*v.n}`,v.s[v.i][1]*v.n)],
  fouten:v=>[[v.s[v.i][1]+v.n,'Je telde op. Voor elk kind betaal je een kaartje: keer.'],[v.s[(v.i+1)%4][1]*v.n,'Je keek in de verkeerde rij.']],
  anders:v=>`Zoek de rij van de ${v.s[v.i][0]}. Daar staat de prijs voor 1 kind. Jullie zijn met ${v.n}.`
});

// ================= aanvulling: elk domein op niveau 1 t/m 4 minstens drie leerdoelen =================
// twee lengtes naast elkaar, gemeten in blokjes
FIG.lengtes=lijst=>{ let o=''; lijst.forEach(([naam,n],r)=>{ const y=14+r*46; o+=FIG.t(10,y+22,naam,{a:'start',fs:15}); for(let i=0;i<n;i++) o+=`<rect x="${110+i*30}" y="${y}" width="28" height="28" rx="4" class="${r?'vlak b':'vlak a'}"/>` });
  return FIG.wrap(o,Math.max(260,120+Math.max(...lijst.map(x=>x[1]))*30),20+lijst.length*46) };
// beeldgrafiek: per rij een plaatje per stem
FIG.picto=(rijen,emoji)=>{ let o=''; rijen.forEach(([naam,n],r)=>{ const y=10+r*38; o+=FIG.t(10,y+22,naam,{a:'start',fs:15}); for(let i=0;i<n;i++) o+=`<text x="${110+i*30}" y="${y+24}" font-size="22">${emoji}</text>` });
  return FIG.wrap(o,Math.max(260,130+Math.max(...rijen.map(x=>x[1]))*30),16+rijen.length*38) };

L({id:'V01.groepjes',niv:1,dom:'V',sub:'vtabel',naam:'Groepjes van evenveel',
  uitleg:'Zie je groepjes die even groot zijn? Tel dan met sprongen: 3, 6, 9. Dat gaat sneller dan één voor één.',
  gen(r){ const g=r.int(2,4),n=r.int(2,5); const [e,m,i]=r.pick(SNOEP); return {g,n,m,i,zak:r.pick(['zakjes','bakjes','doosjes'])} },
  vraag:v=>`Er zijn ${v.g} ${v.zak}. In elk ${v.zak.slice(0,-1)} zitten ${v.n} ${v.m}. Hoeveel ${v.m} zijn het samen?`,
  fig:v=>FIG.groepjes(v.g,v.n,v.i),
  antw:v=>v.g*v.n,
  stappen:v=>[st(`Spring steeds ${v.n} verder: ${Array.from({length:v.g},(_,k)=>(k+1)*v.n).join(', ')}`),st(`Samen ${v.g*v.n}`,v.g*v.n)],
  fouten:v=>[[v.g+v.n,`Je telde ${v.g} en ${v.n} bij elkaar. Tel alle ${v.m}.`],[(v.g-1)*v.n,'Je bent één groepje vergeten.']],
  anders:v=>`Wijs elk groepje aan en zeg hardop: ${Array.from({length:v.g},(_,k)=>(k+1)*v.n).join(', ')}.`
});
L({id:'M01.lengte',niv:1,dom:'M',sub:'eenheden',naam:'Lengtes vergelijken met blokjes',
  uitleg:'Je meet een lengte door blokjes op een rij te leggen. Meer blokjes is langer. Het verschil zie je aan de blokjes die over zijn.',
  gen(r){ const d=r.shuffle([['potlood','gum'],['slang','worm'],['trein','auto'],['sjaal','sok']]).pop(); const a=r.int(5,10),b=r.int(2,a-1); return {d,a,b} },
  vraag:v=>{ const L=w=>w==='potlood'?'het':'de', H=w=>w==='potlood'?'Het':'De'; return `${H(v.d[0])} ${v.d[0]} is ${v.a} blokjes lang. ${H(v.d[1])} ${v.d[1]} is ${v.b} blokjes lang. Hoeveel blokjes is ${L(v.d[0])} ${v.d[0]} langer?` },
  fig:v=>FIG.lengtes([[v.d[0],v.a],[v.d[1],v.b]]),
  antw:v=>v.a-v.b,
  stappen:v=>[st(`${v.a} blokjes en ${v.b} blokjes`),st(`${v.a} − ${v.b} = ${v.a-v.b}`,v.a-v.b)],
  fouten:v=>[[v.a+v.b,'Je telde alle blokjes. Je zoekt hoeveel er meer zijn.'],[v.a,`Dat is de hele ${v.d[0]}.`]],
  anders:v=>`Leg je vinger onder de blokjes. Welke blokjes van de ${v.d[0]} hebben geen buurman eronder? Tel die.`
});
L({id:'B01.picto',niv:1,dom:'B',sub:'grafieken',naam:'Een beeldgrafiek lezen',
  uitleg:'In een beeldgrafiek is elk plaatje één kind. Tel de plaatjes in een rij. Welke rij is het langst?',
  gen(r){ const f=r.shuffle(['appel','banaan','peer','druif']).slice(0,3); const w=r.shuffle([1,2,3,4,5,6,7]).slice(0,3); let i=r.int(0,2),j; do{j=r.int(0,2)}while(j===i||w[j]===w[i]); if(w[i]<w[j]) [i,j]=[j,i]; return {f,w,i,j,t:r.pick(['een','meer'])} },
  vraag:v=>v.t==='een'?`Elk kind kiest zijn lievelingsfruit. Elk plaatje is één kind. Hoeveel kinderen kiezen ${v.f[v.i]}?`:`Elk plaatje is één kind. Hoeveel meer kinderen kiezen ${v.f[v.i]} dan ${v.f[v.j]}?`,
  fig:v=>FIG.picto(v.f.map((x,k)=>[x,v.w[k]]),'🙂'),
  antw:v=>v.t==='een'?v.w[v.i]:v.w[v.i]-v.w[v.j],
  stappen:v=>v.t==='een'?[st(`Tel de plaatjes bij ${v.f[v.i]}: ${v.w[v.i]}`,v.w[v.i])]:[st(`${v.f[v.i]}: ${v.w[v.i]}, ${v.f[v.j]}: ${v.w[v.j]}`),st(`${v.w[v.i]} − ${v.w[v.j]} = ${v.w[v.i]-v.w[v.j]}`,v.w[v.i]-v.w[v.j])],
  fouten:v=>v.t==='een'?[[v.w[(v.i+1)%3],'Dat is een andere rij.'],[v.w[v.i]+1,'Tel nog eens precies.']]:[[v.w[v.i]+v.w[v.j],'Je telde beide rijen. Je zoekt hoeveel meer.'],[v.w[v.i],`Dat zijn alle kinderen bij ${v.f[v.i]}.`]],
  anders:v=>`Zet je vinger op het eerste plaatje van de rij en tel tot het laatste.`
});
L({id:'V02.keerzoveel',niv:2,dom:'V',sub:'vtabel',naam:'Twee keer, drie keer zoveel',
  uitleg:'Drie keer zoveel betekent: drie keer hetzelfde aantal. Noor heeft 4, dan is drie keer zoveel 4 + 4 + 4 = 12.',
  gen(r){ const f=r.int(2,5),n=r.int(2,10); const [e,m]=r.pick(SNOEP); const a=kind(r); let b; do{b=kind(r)}while(b===a); return {f,n,m,a,b} },
  vraag:v=>`${v.b} heeft ${v.n} ${v.m}. ${v.a} heeft er ${['','','twee','drie','vier','vijf'][v.f]} keer zoveel. Hoeveel ${v.m} is dat?`,
  antw:v=>v.f*v.n,
  stappen:v=>[st(`${v.f} keer ${v.n}`),st(`${v.f} × ${v.n} = ${v.f*v.n}`,v.f*v.n)],
  fouten:v=>[[v.f+v.n,`Je deed er ${v.f} bij. Het is ${v.f} keer zoveel.`],[v.n,`Dat heeft ${v.b}.`]],
  anders:v=>`Teken ${v.f} rijtjes van ${v.n} streepjes. Tel alle streepjes.`
});
L({id:'B02.staaf',niv:2,dom:'B',sub:'grafieken',naam:'Een staaf aflezen',
  uitleg:'Ga met je vinger naar de bovenkant van de staaf. Ga dan recht naar links. Daar lees je het getal.',
  gen(r){ const d=r.shuffle(['voetbal','zwemmen','dansen','judo','tennis']).slice(0,4); const w=d.map(()=>r.int(1,10)); return {d,w,i:r.int(0,3)} },
  vraag:v=>`De kinderen van een klas kiezen hun lievelingssport. Hoeveel kinderen kiezen ${v.d[v.i]}?`,
  fig:v=>FIG.staaf(v.d,v.w,{ymax:10,ys:1,yl:'aantal kinderen'}),
  antw:v=>v.w[v.i],
  stappen:v=>[st(`De staaf bij ${v.d[v.i]} komt tot ${v.w[v.i]}`,v.w[v.i])],
  fouten:v=>[[v.w[(v.i+1)%4]===v.w[v.i]?v.w[v.i]+1:v.w[(v.i+1)%4],'Kijk goed welke staaf bij '+v.d[v.i]+' hoort.'],[v.w[v.i]===10?9:v.w[v.i]+1,'Lees precies af bij de bovenkant.']],
  anders:v=>`Leg een liniaal plat op de bovenkant van de staaf bij ${v.d[v.i]}. Welk getal raakt hij links?`
});
L({id:'V03.perstuk',niv:3,dom:'V',sub:'vtabel',naam:'Eerst de prijs van één',
  uitleg:'Weet je wat een paar dingen kosten? Reken eerst uit wat één kost. Daarna kun je elk aantal uitrekenen.',
  gen(r){ const p=r.int(2,9),a=r.int(2,5); let b; do{b=r.int(2,9)}while(b===a); const d=r.pick([['ijsjes','ijsje'],['kaartjes','kaartje'],['schriften','schrift'],['broodjes','broodje']]); return {p,a,b,d} },
  vraag:v=>`${v.a} ${v.d[0]} kosten samen € ${v.a*v.p}. Hoeveel euro kosten ${v.b} ${v.d[0]}?`,
  antw:v=>v.b*v.p, eenheid:'€',
  stappen:v=>[st(`1 ${v.d[1]}: ${v.a*v.p} : ${v.a} = ${v.p}`,v.p),st(`${v.b} ${v.d[0]}: ${v.b} × ${v.p} = ${v.b*v.p}`,v.b*v.p)],
  fouten:v=>[[v.p,`Zoveel kost 1 ${v.d[1]}. Je wilt er ${v.b}.`],[v.a*v.p+(v.b-v.a),'Je telde het verschil in aantal erbij. Reken met de prijs van één.']],
  anders:v=>({tekst:'Zet het in een tabel. Eerst naar 1, dan naar '+v.b+'.',tabel:{kop:['aantal','prijs (€)'],rijen:[[v.a,v.a*v.p],[1,'?'],[v.b,'?']]}})
});
L({id:'M03.gewicht',niv:3,dom:'M',sub:'eenheden',naam:'Kilo en gram',
  uitleg:'1 kilo (kg) is 1000 gram. Een halve kilo is 500 gram. Reken eerst alles om naar gram.',
  gen(r){ const kg=r.int(1,3),g=r.pick([250,500,750,200,400,600]); return {kg,g,d:r.pick(['meel','suiker','aardappels','appels'])} },
  vraag:v=>`Er ligt een zak met ${v.kg} kilo ${v.d}. Je gebruikt ${v.g} gram. Hoeveel gram ${v.d} is er nog over?`,
  antw:v=>v.kg*1000-v.g, eenheid:'gram',
  stappen:v=>[st(`${v.kg} kilo = ${v.kg*1000} gram`,v.kg*1000),st(`${v.kg*1000} − ${v.g} = ${v.kg*1000-v.g}`,v.kg*1000-v.g)],
  fouten:v=>[[Math.abs(v.kg*100-v.g)||v.kg*100+1,'1 kilo is 1000 gram, niet 100.'],[v.kg*1000+v.g,'Je gebruikt het op, dus er gaat iets af.']],
  anders:v=>`Denk aan pakken van 1000 gram. ${v.kg} pak${v.kg>1?'ken':''} is ${v.kg*1000} gram. Haal er ${v.g} gram af.`
});
L({id:'B03.reeks',niv:3,dom:'B',sub:'formules',naam:'Getallenrijen voortzetten',
  uitleg:'Kijk hoeveel er steeds bij komt of af gaat. Doe dat dan nog een paar keer.',
  gen(r){ const s=r.int(1,20),d=r.pick([3,4,5,6,25,-2,-3]); const st0=d<0?s+30:s; const k=r.int(6,8); return {s:st0,d,k} },
  vraag:v=>`Kijk naar de rij: ${[0,1,2,3].map(i=>v.s+i*v.d).join(', ')}, … Welk getal staat op plek ${v.k}?`,
  antw:v=>v.s+(v.k-1)*v.d,
  stappen:v=>[st(`Er gaat steeds ${v.d>0?v.d+' bij':(-v.d)+' af'}`),st(`Plek 4 is ${v.s+3*v.d}. Nog ${v.k-4} keer ${v.d>0?'erbij':'eraf'}`),st(`Plek ${v.k}: ${v.s+(v.k-1)*v.d}`,v.s+(v.k-1)*v.d)],
  fouten:v=>[[v.s+v.k*v.d,'Je deed één stap te veel. Plek 1 is het eerste getal.'],[v.s+4*v.d,'Dat is plek 5.']],
  anders:v=>`Schrijf de rij verder op, tot je ${v.k} getallen hebt: ${[0,1,2,3].map(i=>v.s+i*v.d).join(', ')}, …`
});
L({id:'V04.korting',niv:4,dom:'V',sub:'procent',naam:'De helft of een kwart korting',
  uitleg:'Bij de helft korting betaal je de andere helft. Bij een kwart korting deel je eerst door 4 en haal je dat van de prijs af.',
  gen(r){ const k=r.pick(['helft','kwart']); const p=k==='helft'?r.int(3,25)*2:r.int(2,15)*4; return {k,p,d:r.pick(['spel','skateboard','boek','voetbal','knuffel'])} },
  vraag:v=>`Een ${v.d} kost € ${v.p}. Je krijgt ${v.k==='helft'?'de helft':'een kwart'} korting. Hoeveel euro betaal je?`,
  antw:v=>v.k==='helft'?v.p/2:v.p*3/4, eenheid:'€',
  stappen:v=>v.k==='helft'?[st(`Korting: ${v.p} : 2 = ${v.p/2}`,v.p/2),st(`Je betaalt ${v.p} − ${v.p/2} = ${v.p/2}`,v.p/2)]:[st(`Korting: ${v.p} : 4 = ${v.p/4}`,v.p/4),st(`Je betaalt ${v.p} − ${v.p/4} = ${v.p*3/4}`,v.p*3/4)],
  fouten:v=>v.k==='helft'?[[v.p,'Dat is de prijs zonder korting.'],[v.p-2,'De helft korting is niet € 2 eraf.']]:[[v.p/4,'Dat is de korting. Je vraagt wat je betaalt.'],[v.p-4,'Een kwart is niet € 4. Deel de prijs door 4.']],
  anders:v=>({tekst:`Teken een strook van € ${v.p} in ${v.k==='helft'?2:4} stukken.`,svg:FIG.strook(1,v.k==='helft'?2:4)})
});
L({id:'B04.staaf',niv:4,dom:'B',sub:'grafieken',naam:'Staafgrafiek met grote getallen',
  uitleg:'Kijk eerst wat één stap op de as waard is: hier 100. Halverwege twee strepen is 50 erbij.',
  gen(r){ const d=['ma','di','wo','do','vr','za','zo']; const w=d.map((x,i)=>r.int(i>=5?8:2,i>=5?16:9)*50); return {d,w,t:r.pick(['weekend','een'])} },
  vraag:v=>v.t==='weekend'?`De grafiek laat zien hoeveel mensen het zwembad bezochten. Hoeveel bezoekers waren er in het weekend (za en zo) samen?`:`De grafiek laat zien hoeveel mensen het zwembad bezochten. Hoeveel bezoekers waren er op woensdag?`,
  fig:v=>FIG.staaf(v.d,v.w,{ymax:800,ys:100,yl:'bezoekers'}),
  antw:v=>v.t==='weekend'?v.w[5]+v.w[6]:v.w[2],
  stappen:v=>v.t==='weekend'?[st(`za ${v.w[5]}, zo ${v.w[6]}`),st(`${v.w[5]} + ${v.w[6]} = ${v.w[5]+v.w[6]}`,v.w[5]+v.w[6])]:[st(`De staaf bij wo komt tot ${v.w[2]}`,v.w[2])],
  fouten:v=>v.t==='weekend'?[[v.w[6],'Dat is alleen zondag. Tel zaterdag erbij.'],[v.w[5]+v.w[6]+100,'Lees precies af. Tussen twee strepen zit 50.']]:[[v.w[2]%100?v.w[2]-50:v.w[2]+50,'Kijk goed: halverwege twee strepen is 50.'],[v.w[3]===v.w[2]?v.w[2]+100:v.w[3],'Dat is donderdag.']],
  anders:v=>`Elke streep is 100 meer. Ligt de staaf tussen twee strepen in? Dan is het 50 meer dan de onderste.`
});

// interleaving: leerdoelen die kinderen makkelijk door elkaar halen, worden na een reeks afgewisseld
[['G01.plusmin','V01.dubbel'],['V01.groepjes','V01.eerlijk'],['G02.tafels','V02.keerverdelen'],['V02.keerzoveel','G02.tafels'],['M02.klok','M03.tijdsduur'],['G03.keer','G03.rest'],['M03.omtrek','M04.opp'],['V03.perstuk','V03.recept'],['G04.breukvan','V04.korting'],['M04.eenheden','M03.gewicht']]
  .forEach(([a,b])=>{ if(LD[a]&&LD[b]){ LD[a].verwar=[...new Set((LD[a].verwar||[]).concat(b))]; LD[b].verwar=[...new Set((LD[b].verwar||[]).concat(a))] } });

// ===== Uitbreiding niveau 1 t/m 5: subdomeinen die nog ontbraken, echte misconcepties en saboteurs =====
// Doel: elk niveau dekt alle vier de domeinen breed (getallen, verhoudingen, meten en meetkunde, verbanden),
// met afleiders die een echte denkfout laten zien in plaats van een willekeurig getal.

const NIEUW_VANAF_LDS=LDS.length;   // leerdoelen vanaf hier zijn toegevoegd op 29-11-2026 (zie het eind van n13.js)
const DAGEN=['maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag','zondag'];
const uniekOpties=(goed,f)=>{ const u=[]; f.forEach(x=>{ if(x[0]!==goed&&!u.some(y=>y[0]===x[0])) u.push(x) }); return [[goed,true]].concat(u.slice(0,3).map(x=>[x[0],false,x[1]])) };
const zonderGelijk=(goed,f)=>f.filter(x=>Number.isFinite(x[0])&&Math.abs(x[0]-goed)>1e-9);

// vlakke figuur met n hoeken (regelmatig), of een rechthoek
FIG.vorm=(n,recht=false)=>{ let p; if(recht) p=[[40,40],[260,40],[260,150],[40,150]]; else { p=[]; for(let i=0;i<n;i++){ const a=(i/n)*2*Math.PI-Math.PI/2+(n===4?Math.PI/4:0); p.push([150+80*Math.cos(a),100+80*Math.sin(a)]) } }
  return FIG.wrap(`<polygon points="${p.map(q=>q.map(z=>Math.round(z)).join(',')).join(' ')}" class="vlak a" stroke="var(--ink)" stroke-width="3"/>`,300,195,'style="max-width:260px"') };
// hoek van g graden, met een boogje
FIG.hoek=g=>{ const x0=70,y0=170,L=180,a=g*Math.PI/180, x1=x0+L*Math.cos(a), y1=y0-L*Math.sin(a), r=34, bx=x0+r*Math.cos(a), by=y0-r*Math.sin(a);
  const boog=g===90?`<polyline points="${x0+24},${y0} ${x0+24},${y0-24} ${x0},${y0-24}" fill="none" stroke="var(--acc)" stroke-width="3"/>`:`<path d="M ${x0+r} ${y0} A ${r} ${r} 0 0 0 ${bx.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="var(--acc)" stroke-width="3"/>`;
  return FIG.wrap(`<line x1="${x0}" y1="${y0}" x2="${x0+L}" y2="${y0}" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/><line x1="${x0}" y1="${y0}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>${boog}`,300,190,'style="max-width:280px"') };
// staande thermometer van lo tot hi met een markering
FIG.thermo=(lo,hi,punten)=>{ const h=220,y=t=>14+(hi-t)/(hi-lo)*(h-30); let o=`<rect x="60" y="8" width="22" height="${h-20}" rx="11" class="vlak leeg"/>`;
  for(let t=lo;t<=hi;t++){ const yy=y(t); o+=`<line x1="${t%5?84:82}" y1="${yy}" x2="${t%5?92:100}" y2="${yy}" class="ax"/>`; if(t%5===0) o+=FIG.t(122,yy+5,String(t).replace('-','−'),{fs:13}) }
  punten.forEach((p,i)=>{ const yy=y(p.t); o+=`<line x1="40" y1="${yy}" x2="60" y2="${yy}" stroke="var(--acc)" stroke-width="3"/>`+FIG.t(34,yy+5,p.label,{a:'end',fs:13}) });
  return FIG.wrap(o,160,h,'style="max-width:180px"') };

// ================= NIVEAU 1 =================
L({id:'G01.sprongen',niv:1,dom:'G',sub:'getalbegrip',naam:'Sprongen: tel verder met 2, 5 of 10',
  uitleg:'Kijk hoe groot de sprong is. Van 4 naar 6 is een sprong van 2. Doe dezelfde sprong nog een keer.',
  gen(r){ const s=r.pick([2,2,5,10]); const b=s===10?r.pick([10,20,30]):s===5?r.pick([0,5,10]):r.int(1,8); return {s,b,rij:[0,1,2,3].map(i=>b+i*s)} },
  vraag:v=>`Welk getal komt hierna? ${v.rij.join(', ')}, …`,
  antw:v=>v.b+4*v.s,
  stappen:v=>[st(`De sprong is ${v.s}`,v.s),st(`${v.rij[3]} + ${v.s} = ${v.b+4*v.s}`,v.b+4*v.s)],
  fouten:v=>[[v.rij[3]+1,'Je telde één verder. Kijk hoe groot de sprong is.'],[v.rij[3]+2*v.s,'Je sprong twee keer. Er komt maar één getal bij.'],[v.rij[3],'Dat getal staat er al. Wat komt erna?']],
  anders:v=>`Zeg de rij hardop: ${v.rij.join(', ')}. Elke keer komt er ${v.s} bij.`
});
L({id:'G01.groter',niv:1,dom:'G',sub:'getalbegrip',naam:'Welk getal is het grootst?',
  uitleg:'Kijk eerst naar het tiental. Een getal met een tiental (zoals 13) is groter dan een getal zonder tiental (zoals 9).',
  gen(r){ let t; do{ t=r.shuffle([11,12,13,14,15,16,17,18,19,20]).slice(0,2) }while(Math.abs(t[0]-t[1])<2); return {e:r.int(7,9),t,d:r.int(2,6)} },
  vraag:v=>`Welk getal is het grootst?`,
  opties:v=>{ const g=Math.max(...v.t), k=Math.min(...v.t); return uniekOpties(String(g),[[String(v.e),`${v.e} is een groot cijfer, maar ${g} heeft een tiental. Dat is meer.`],[String(k),`${k} is kleiner dan ${g}. Kijk naar het tweede cijfer.`],[String(v.d),`${v.d} is juist een klein getal.`]]) },
  anders:v=>({tekst:'Zoek de getallen op de getallenlijn. Hoe verder naar rechts, hoe groter.',svg:FIG.lijn(0,20,1,[{x:v.e,label:String(v.e)},{x:v.t[0],label:String(v.t[0])},{x:v.t[1],label:String(v.t[1])}],5)})
});
L({id:'G01.dubbel',niv:1,dom:'G',sub:'bewerkingen',naam:'Dubbelen en bijna-dubbelen',verwar:['G01.plusmin'],
  uitleg:'Dubbelen ken je uit je hoofd: 6 + 6 = 12. Bij 6 + 7 is het één meer: 13.',
  gen(r){ const a=r.int(2,9),bijna=r.ja(.6); return {a,b:bijna?a+1:a} },
  vraag:v=>`${v.a} + ${v.b} = ?`,
  antw:v=>v.a+v.b,
  stappen:v=>v.a===v.b?[st(`Dubbel ${v.a} = ${2*v.a}`,2*v.a)]:[st(`Dubbel ${v.a} = ${2*v.a}`,2*v.a),st(`En nog 1 erbij: ${2*v.a+1}`,2*v.a+1)],
  fouten:v=>zonderGelijk(v.a+v.b,[[2*v.a,'Dat is dubbel '+v.a+'. Er komt er nog één bij.'],[v.a+v.b+1,'Eén te veel. Kijk goed: is het dubbel of bijna dubbel?'],[v.a+v.b-1,'Eén te weinig. Tel nog eens.'],[2*v.b+1,'Begin bij dubbel '+v.a+'.']]),
  anders:v=>`Denk aan je handen of een dobbelsteen: ${v.a} en ${v.a} is ${2*v.a}.${v.a!==v.b?' Daarna nog 1 erbij.':''}`
});
L({id:'M01.vormen',niv:1,dom:'M',sub:'meetkunde',naam:'Vormen: hoeveel hoeken?',
  uitleg:'Een hoek is een punt waar twee rechte randen samenkomen. Tel ze rond, en begin bij een hoek die je onthoudt.',
  gen(r){ const [n,naam,recht]=r.pick([[3,'driehoek',false],[4,'vierkant',false],[4,'rechthoek',true],[5,'vijfhoek',false],[6,'zeshoek',false]]); return {n,naam,recht} },
  vraag:v=>`Hoeveel hoeken heeft deze vorm?`,
  fig:v=>FIG.vorm(v.n,v.recht),
  antw:v=>v.n,
  stappen:v=>[st(`Tel de punten rond: ${Array.from({length:v.n},(x,i)=>i+1).join(', ')}`,v.n)],
  fouten:v=>[[v.n+1,'Je telde de eerste hoek twee keer. Leg je vinger op de hoek waar je begint.'],[v.n-1,'Je bent er één vergeten. Tel rond tot je terug bent.'],[2*v.n,'Je telde de randen en de hoeken samen. Alleen de punten zijn hoeken.']],
  anders:v=>`Dit is een ${v.naam}. Zet een stip op elke hoek en tel de stippen.`
});
L({id:'B01.kalender',niv:1,dom:'B',sub:'tabellen',naam:'Dagen van de week',
  uitleg:'De week gaat zo: maandag, dinsdag, woensdag, donderdag, vrijdag, zaterdag, zondag. Na zondag begint het weer bij maandag.',
  gen(r){ return {d:r.int(0,6),k:r.int(1,3),na:r.ja(.75)} },
  vraag:v=>v.na?`Vandaag is het ${DAGEN[v.d]}. Welke dag is het over ${v.k===1?'1 dag':v.k+' dagen'}?`:`Vandaag is het ${DAGEN[v.d]}. Welke dag was het gisteren?`,
  opties:v=>{ const z=v.na?v.k:-1, g=DAGEN[(v.d+z+7)%7]; return uniekOpties(g,[[DAGEN[v.d],'Dat is vandaag.'],[DAGEN[(v.d+z+(v.na?1:-1)+7)%7],'Je ging één dag te ver.'],[DAGEN[(v.d-z+7)%7],v.na?'Je ging terug. Over een paar dagen is later.':'Gisteren is één dag eerder, niet later.']]) },
  anders:v=>`Zeg de dagen op en begin bij ${DAGEN[v.d]}. ${v.na?'Tel '+v.k+' verder.':'Ga één terug.'}`
});

// ================= NIVEAU 2 =================
L({id:'G02.halveren',niv:2,dom:'G',sub:'breuken',naam:'De helft van …',
  uitleg:'De helft is: eerlijk verdelen in 2 gelijke stukken. De helft van 16 is 8, want 8 + 8 = 16.',
  gen(r){ const h=r.int(3,20); const [e,m,i]=r.pick(SNOEP); return {h,n:2*h,m,i,k:kind(r)} },
  vraag:v=>`${v.k} heeft ${v.n} ${v.m}. De helft geeft ${v.k} aan een vriendje. Hoeveel ${v.m} krijgt het vriendje?`,
  antw:v=>v.h,
  stappen:v=>[st(`Helft = verdelen in 2`),st(`${v.h} + ${v.h} = ${v.n}, dus de helft is ${v.h}`,v.h)],
  fouten:v=>[[v.n*2,'Je nam het dubbele. De helft is juist minder.'],[v.n-2,'Je haalde er 2 af. De helft is in 2 gelijke stukken verdelen.'],[v.h+1,'Bijna. Controleer: is '+(v.h+1)+' + '+(v.h+1)+' gelijk aan '+v.n+'?']],
  anders:v=>({tekst:`Verdeel ze om de beurt: één voor jou, één voor je vriendje. Of zoek het dubbel: welk getal + hetzelfde getal is ${v.n}?`,svg:FIG.strook(1,2)})
});
L({id:'G02.verschil',niv:2,dom:'G',sub:'bewerkingen',naam:'Hoeveel scheelt het?',
  uitleg:'Het verschil is hoeveel er nog bij moet. Van 8 naar 13 is 5. Je kunt optellen vanaf het kleine getal, of het kleine van het grote afhalen.',
  gen(r){ const a=r.int(4,12),d=r.int(3,9); const [n1,n2]=[kind(r),kind(r)]; return {a,b:a+d,d,n1,n2:n2===n1?'haar broer':n2,c:r.pick(['jaar','knikkers','stickers'])} },
  vraag:v=>v.c==='jaar'?`${v.n1} is ${v.a} jaar. ${v.n2[0].toUpperCase()+v.n2.slice(1)} is ${v.b} jaar. Hoeveel jaar scheelt dat?`:`${v.n1} heeft ${v.a} ${v.c}. ${v.n2[0].toUpperCase()+v.n2.slice(1)} heeft er ${v.b}. Hoeveel ${v.c} heeft ${v.n2} meer?`,
  antw:v=>v.d,
  stappen:v=>[st(`Van ${v.a} naar ${v.b}`),st(`${v.b} − ${v.a} = ${v.d}`,v.d)],
  fouten:v=>[[v.a+v.b,'Je telde ze bij elkaar. De vraag is hoeveel het scheelt.'],[v.d+1,'Je telde het begingetal mee. Spring van '+v.a+' naar '+v.b+' en tel de sprongen.'],[v.d-1,'Eén te weinig. Tel de sprongen nog eens.']],
  anders:v=>({tekst:`Begin bij ${v.a} op de getallenlijn en spring naar ${v.b}. Hoeveel sprongen zijn dat?`,svg:FIG.lijn(0,25,1,[{x:v.a,label:String(v.a)},{x:v.b,label:String(v.b),k:'b'}],5)}),
  sab:v=>({intro:`${v.n1} heeft ${v.a} en ${v.n2} heeft ${v.b}. Bram rekent uit hoeveel het scheelt.`,stappen:[`De getallen zijn ${v.a} en ${v.b}.`,`Ik doe ${v.a} + ${v.b} = ${v.a+v.b}.`,`Het scheelt ${v.a+v.b}.`],fout:1,juist:v.d,check:v.a+v.b,vraag:'Hoeveel scheelt het echt?',uitleg:'Bij hoeveel het scheelt doe je min, of je telt door vanaf het kleine getal.',goed:[`${v.b} − ${v.a} = ${v.d}`]})
});
L({id:'M02.vormen3d',niv:2,dom:'M',sub:'meetkunde',naam:'Ruimtefiguren: kubus, bol, cilinder',
  uitleg:'Een kubus heeft 6 vierkante vlakken (zoals een dobbelsteen). Een bol is overal rond (een bal). Een cilinder heeft twee ronde vlakken (een blik). Een balk heeft rechthoeken (een doos).',
  gen(r){ return {x:r.pick([['🎲','een dobbelsteen','kubus'],['⚽','een voetbal','bol'],['🥫','een blik soep','cilinder'],['📦','een schoenendoos','balk'],['🍦','een ijshoorntje','kegel']])} },
  vraag:v=>`Welke vorm heeft ${v.x[1]} ${v.x[0]}?`,
  opties:v=>{ const fb={kubus:'Een kubus heeft zes gelijke vierkanten, zoals een dobbelsteen.',bol:'Een bol is overal rond. Hij heeft geen platte kant.',cilinder:'Een cilinder heeft boven en onder een rondje, zoals een blik.',balk:'Een balk is een doos met rechthoeken. Niet alle kanten zijn even lang.',kegel:'Een kegel heeft een punt en een rond vlak.'};
    const verwar={kubus:['balk','cilinder','bol'],bol:['cilinder','kegel','kubus'],cilinder:['bol','balk','kegel'],balk:['kubus','cilinder','kegel'],kegel:['cilinder','bol','kubus']}[v.x[2]];
    return uniekOpties(v.x[2],verwar.map(w=>[w,fb[w]])) },
  anders:v=>`Pak in gedachten ${v.x[1]} vast. Is hij overal rond, heeft hij platte vierkanten of rechthoeken, of een rond vlak?`
});
L({id:'M02.kannen',niv:2,dom:'M',sub:'inhoud',naam:'Inhoud: hoeveel bekers?',verwar:['G02.verschil'],
  uitleg:'Inhoud is hoeveel erin past. Gaan er in één kan 4 bekers, dan gaan er in 3 kannen 4 + 4 + 4 = 12 bekers.',
  gen(r){ let a,b; do{ a=r.int(2,5); b=r.int(2,4) }while(a===2&&b===2); return {a,b,w:r.pick(['limonade','water','melk'])} },
  vraag:v=>`Met één kan ${v.w} vul je ${v.a} bekers. Hoeveel bekers vul je met ${v.b} kannen?`,
  fig:v=>FIG.groepjes(v.b,v.a,'🥤'),
  antw:v=>v.a*v.b,
  stappen:v=>[st(Array(v.b).fill(v.a).join(' + ')),st(`= ${v.a*v.b}`,v.a*v.b)],
  fouten:v=>zonderGelijk(v.a*v.b,[[v.a+v.b,'Je telde de kannen en de bekers bij elkaar. Elke kan geeft '+v.a+' bekers.'],[v.a*(v.b+1),'Je deed één kan te veel.'],[v.a*(v.b-1),'Je vergat één kan.']]),
  anders:v=>`Teken ${v.b} kannen en zet bij elke kan ${v.a} streepjes. Tel alle streepjes.`,
  sab:v=>({intro:`Met één kan vul je ${v.a} bekers. Noor rekent uit hoeveel bekers ${v.b} kannen zijn.`,stappen:[`Eén kan is ${v.a} bekers.`,`Er zijn ${v.b} kannen, dus ${v.a} + ${v.b} = ${v.a+v.b}.`,`Antwoord: ${v.a+v.b} bekers.`],fout:1,juist:v.a*v.b,check:v.a+v.b,vraag:'Hoeveel bekers zijn het echt?',uitleg:'Elke kan geeft '+v.a+' bekers. Dus tel je '+v.b+' keer '+v.a+'.',goed:[`${Array(v.b).fill(v.a).join(' + ')} = ${v.a*v.b}`]})
});
L({id:'M02.hokjes',niv:2,dom:'M',sub:'oppervlak',naam:'Oppervlakte: hokjes tellen',
  uitleg:'Oppervlakte is hoeveel hokjes de figuur bedekt. Tel rij voor rij: 3 rijen van 5 is 5, 10, 15.',
  gen(r){ return {b:r.int(3,6),h:r.int(2,4)} },
  vraag:v=>`Hoeveel hokjes is deze rechthoek groot?`,
  fig:v=>FIG.hokjes(v.b,v.h),
  antw:v=>v.b*v.h,
  stappen:v=>[st(`${v.h} rijen van ${v.b}`),st(Array(v.h).fill(v.b).join(' + ')+` = ${v.b*v.h}`,v.b*v.h)],
  fouten:v=>zonderGelijk(v.b*v.h,[[2*v.b+2*v.h-4,'Je telde alleen de hokjes aan de rand. De hokjes in het midden tellen ook.'],[v.b+v.h,'Je telde één rij en één kolom. Tel alle rijen.'],[v.b*(v.h-1),'Je bent een rij vergeten.']]),
  anders:v=>`Tel de bovenste rij: ${v.b}. Hoeveel rijen zijn er? Tel dan steeds ${v.b} erbij.`
});
L({id:'B02.kalender',niv:2,dom:'B',sub:'tabellen',naam:'Kalender: over een week',
  uitleg:'Een week heeft 7 dagen. Over een week is de datum 7 hoger. Over twee weken 14 hoger.',
  gen(r){ const w=r.pick([1,1,2]); return {w,d:r.int(1,31-7*w),m:r.pick(MAANDEN.filter((x,i)=>i!==1)),k:kind(r),f:r.pick(['een feestje','zwemles','een schoolreisje','de tandarts'])} },
  vraag:v=>`Het is vandaag ${v.d} ${v.m}. ${v.k} heeft over ${v.w===1?'een week':'twee weken'} ${v.f}. Welke datum is dat?`,
  antw:v=>v.d+7*v.w, toon:(x,v)=>x+' '+v.m,
  stappen:v=>[st(`${v.w===1?'Een week':'Twee weken'} = ${7*v.w} dagen`,7*v.w),st(`${v.d} + ${7*v.w} = ${v.d+7*v.w}`,v.d+7*v.w)],
  fouten:v=>[[v.d+v.w,'Je telde '+v.w+' dag. Een week heeft 7 dagen.'],[v.d+5*v.w,'Je telde alleen de schooldagen. Een week heeft 7 dagen.'],[v.d+7*v.w+1,'Je telde vandaag mee. Begin te tellen bij morgen.']],
  anders:v=>`Op een kalender staat dezelfde dag van de week recht onder elkaar. Eén rij lager is 7 dagen later.`
});

// ================= NIVEAU 3 =================
L({id:'G03.plaatswaarde',niv:3,dom:'G',sub:'getalbegrip',naam:'Wat is een cijfer waard?',
  uitleg:'Hoeveel een cijfer waard is, hangt af van de plek. In 347 is de 3 driehonderd, de 4 veertig en de 7 zeven.',
  gen(r){ let h,t,e; do{ h=r.int(1,9);t=r.int(1,9);e=r.int(1,9) }while(new Set([h,t,e]).size<3); const p=r.pick(['h','t']); return {h,t,e,p,n:100*h+10*t+e} },
  vraag:v=>`Hoeveel is de ${v.p==='h'?v.h:v.t} waard in het getal ${v.n}?`,
  fig:v=>FIG.blokjes(v.h,v.t,v.e),
  antw:v=>v.p==='h'?100*v.h:10*v.t,
  stappen:v=>[st(`${v.n} = ${100*v.h} + ${10*v.t} + ${v.e}`),st(`De ${v.p==='h'?v.h+' staat op de plek van de honderdtallen':v.t+' staat op de plek van de tientallen'}: ${v.p==='h'?100*v.h:10*v.t}`,v.p==='h'?100*v.h:10*v.t)],
  fouten:v=>v.p==='h'?[[v.h,'Dat is het cijfer. Het staat op de plek van de honderdtallen.'],[10*v.h,'Dat is de waarde op de plek van de tientallen. De '+v.h+' staat vooraan: honderdtallen.'],[100*v.h+10*v.t,'Je nam ook de tientallen mee.']]:[[v.t,'Dat is het cijfer. Het staat op de plek van de tientallen.'],[100*v.t,'Dat zou de waarde vooraan zijn. De '+v.t+' staat in het midden: tientallen.'],[10*v.h+v.t,'Dat is het aantal tientallen in het hele getal. De vraag is wat deze '+v.t+' waard is.']],
  anders:v=>`Zet het getal in een schema: H | T | E = ${v.h} | ${v.t} | ${v.e}. Een H is 100, een T is 10.`
});
L({id:'G03.breukvergelijk',niv:3,dom:'G',sub:'breuken',naam:'Welk stuk is groter?',
  uitleg:'Hoe meer stukken je maakt, hoe kleiner elk stuk. Een pizza in 8 stukken geeft kleinere stukken dan in 4 stukken. Dus 1/4 is groter dan 1/8.',
  gen(r){ let a,b; do{ a=r.pick([2,3,4,5,6,8,10]); b=r.pick([2,3,4,5,6,8,10]) }while(a===b); return {a,b,d:r.pick(['pizza','taart','reep chocola'])} },
  vraag:v=>`Twee kinderen krijgen een stuk van een even grote ${v.d}. De ene krijgt 1/${v.a}, de andere 1/${v.b}. Welk stuk is groter?`,
  fig:v=>FIG.strook(1,v.a)+FIG.strook(1,v.b),
  opties:v=>{ const g=Math.min(v.a,v.b), k=Math.max(v.a,v.b); return [[`1/${g}`,true],[`1/${k}`,false,`${k} is een groter getal, maar de ${v.d} is in meer stukken gesneden. Dan is elk stuk kleiner.`],['Ze zijn even groot',false,'Het zijn allebei 1 stuk, maar de stukken zijn niet even groot.']] },
  anders:v=>`Vergelijk de stroken. Bij 1/${Math.max(v.a,v.b)} is de ${v.d} in meer stukken verdeeld. Kijk welk gekleurd stuk langer is.`
});
L({id:'G03.wisselgeld',niv:3,dom:'G',sub:'komma',naam:'Geld met een komma: wisselgeld',
  uitleg:'€ 2,50 is 2 euro en 50 cent. Bij terugrekenen: van € 2,50 naar € 3 is 50 cent, en dan nog naar € 5.',
  gen(r){ const a=r.pick([5,10]); const e=r.int(1,a===5?3:7), c=r.pick([25,50,75]); return {a,b:e+c/100,e,c,d:r.pick(['een boek','een ijsje en een drankje','een cadeautje','een kaartje voor het zwembad'])} },
  vraag:v=>`Je betaalt ${v.d} van ${eur(v.b)} met een briefje van € ${v.a}. Hoeveel geld krijg je terug?`,
  antw:v=>rondaf(v.a-v.b,2), eenheid:'€',
  stappen:v=>[st(`Van ${eur(v.b)} naar € ${v.e+1} is ${100-v.c} cent`,rondaf(1-v.c/100,2)),st(`Van € ${v.e+1} naar € ${v.a} is € ${v.a-v.e-1}`,v.a-v.e-1),st(`Samen ${eur(v.a-v.b)}`,rondaf(v.a-v.b,2))],
  fouten:v=>[[rondaf(v.a-v.e+v.c/100,2),'Je haalde de euro’s eraf, maar telde de centen erbij. De centen moeten er ook af.'],[v.a-v.e,'Je vergat de centen.'],[rondaf(v.a-v.e-1+v.c/100,2),'Je verwisselde de centen. Van '+v.c+' cent naar een hele euro is '+(100-v.c)+' cent.']],
  anders:v=>({tekst:`Tel op vanaf de prijs, zoals in een winkel: ${eur(v.b)}, dan naar € ${v.e+1}, dan naar € ${v.a}.`,svg:FIG.munten([v.a])}),
  sab:v=>({intro:`${v.d[0].toUpperCase()+v.d.slice(1)} kost ${eur(v.b)}. Je betaalt met € ${v.a}. Saar rekent het wisselgeld uit.`,stappen:[`Ik haal eerst de euro’s eraf: ${v.a} − ${v.e} = ${v.a-v.e}.`,`De ${v.c} cent tel ik erbij: ${eur(v.a-v.e+v.c/100)}.`,`Ik krijg ${eur(v.a-v.e+v.c/100)} terug.`],fout:1,juist:rondaf(v.a-v.b,2),check:rondaf(v.a-v.e+v.c/100,2),eenheid:'€',vraag:'Hoeveel krijg je echt terug?',uitleg:'De centen horen bij de prijs, dus die moeten er ook af. Tel liever op vanaf de prijs.',goed:[`${eur(v.b)} + ${eur(1-v.c/100)} = € ${v.e+1}`,`€ ${v.e+1} + € ${v.a-v.e-1} = € ${v.a}`,`Terug: ${eur(v.a-v.b)}`]})
});
L({id:'V03.kaart',niv:3,dom:'V',sub:'schaal',naam:'Kaart lezen: 1 cm is …',
  uitleg:'Op een kaart is alles kleiner. Staat er "1 cm = 100 m", dan is elke centimeter op de kaart 100 meter in het echt.',
  gen(r){ const s=r.pick([10,50,100,200,500]); return {s,c:r.int(2,9),w:r.pick(['van school naar de speeltuin','van huis naar de bakker','over het pad in het park','van de camping naar het strand'])} },
  vraag:v=>`Op een kaart is 1 cm in het echt ${v.s} meter. De weg ${v.w} is op de kaart ${v.c} cm. Hoeveel meter is dat in het echt?`,
  antw:v=>v.c*v.s, eenheid:'m',
  stappen:v=>[st(`1 cm → ${v.s} m`,v.s),st(`${v.c} cm → ${v.c} × ${v.s} = ${v.c*v.s} m`,v.c*v.s)],
  tabel:v=>({kop:['cm op de kaart','meter in het echt'],rijen:[[1,v.s],[v.c,v.c*v.s]],leeg:[[1,1]]}),
  fouten:v=>[[v.c+v.s,'Je telde op. Elke centimeter is '+v.s+' meter, dus het is keer.'],[v.c*v.s*10,'Eén nul te veel. Reken '+v.c+' × '+v.s+'.'],[v.s,'Dat is 1 cm. De weg is '+v.c+' cm.']],
  anders:v=>`Maak een tabel: 1 cm is ${v.s} m, 2 cm is ${2*v.s} m, … Ga door tot ${v.c} cm.`,
  sab:v=>({intro:`Op de kaart is 1 cm in het echt ${v.s} meter. De weg is ${v.c} cm. Finn rekent het uit.`,stappen:[`1 cm is ${v.s} m.`,`${v.c} cm is ${v.s} + ${v.c} = ${v.s+v.c} m.`,`De weg is ${v.s+v.c} meter.`],fout:1,juist:v.c*v.s,check:v.c+v.s,eenheid:'m',vraag:'Hoeveel meter is de weg echt?',uitleg:'Elke centimeter op de kaart is '+v.s+' meter. Dan doe je keer, niet plus.',goed:[`${v.c} × ${v.s} = ${v.c*v.s} m`]})
});
L({id:'M03.flessen',niv:3,dom:'M',sub:'inhoud',naam:'Liters: halve en kwart liters',
  uitleg:'In 1 liter gaan 2 halve liters, of 4 kwart liters. In 3 liter gaan dus 6 halve liters.',
  gen(r){ return {l:r.int(2,6),q:r.pick([2,4]),d:r.pick(['een pan soep','een emmer','een grote kan','een teiltje'])} },
  vraag:v=>`Je vult ${v.d} van ${v.l} liter met flesjes van ${v.q===2?'een halve liter':'een kwart liter'}. Hoeveel flesjes heb je nodig?`,
  antw:v=>v.l*v.q,
  stappen:v=>[st(`In 1 liter gaan ${v.q} flesjes`,v.q),st(`${v.l} × ${v.q} = ${v.l*v.q}`,v.l*v.q)],
  fouten:v=>[[v.l/v.q,'Je deelde. Het flesje is kleiner dan een liter, dus je hebt er juist meer nodig.'],[v.l+v.q,'Je telde op. Per liter heb je '+v.q+' flesjes nodig.'],[v.l*(v.q===2?4:2),v.q===2?'Een halve liter: daar gaan er 2 van in een liter, niet 4.':'Een kwart liter: daar gaan er 4 van in een liter, niet 2.']].filter(x=>Number.isFinite(x[0])),
  anders:v=>`Teken ${v.l} liters naast elkaar en verdeel elke liter in ${v.q} stukken. Tel alle stukken.`
});
L({id:'M03.symmetrie',niv:3,dom:'M',sub:'meetkunde',naam:'Symmetrie: spiegelen',
  uitleg:'Een figuur is symmetrisch als je hem zo kunt vouwen dat de twee helften precies op elkaar passen. De vouwlijn heet spiegelas.',
  gen(r){ return {g:r.pick(['A','H','M','O','T','U','V','W','X','Y']),f:r.shuffle(['F','G','J','L','N','P','R','S','Z']).slice(0,3)} },
  vraag:v=>`Welke letter is symmetrisch? Je kunt hem dan dubbelvouwen zodat de helften precies op elkaar passen.`,
  opties:v=>[[v.g,true]].concat(v.f.map(x=>[x,false,['N','S','Z'].includes(x)?`De ${x} ziet er hetzelfde uit als je hem omdraait, maar vouwen lukt niet: de helften passen niet op elkaar.`:`Vouw de ${x} in gedachten dubbel. De twee helften passen niet op elkaar.`])),
  anders:v=>`Zet een spiegeltje midden op de letter ${v.g}. Zie je dan weer de hele letter? Dan is hij symmetrisch.`
});

// ================= NIVEAU 4 =================
L({id:'G04.negatief',niv:4,dom:'G',sub:'negatief',naam:'Onder nul: temperatuur',
  uitleg:'Onder nul tel je met een minteken: −3 °C is 3 graden onder nul. Van −3 naar 5 ga je eerst 3 omhoog naar 0, dan nog 5.',
  gen(r){ const a=r.int(1,8),b=r.int(2,10); return {a,b,w:r.pick(['’s nachts','vanochtend vroeg'])} },
  vraag:v=>`Het was ${v.w} −${v.a} °C. ’s Middags is het ${v.b} °C. Hoeveel graden is het warmer geworden?`,
  fig:v=>FIG.thermo(-10,15,[{t:-v.a,label:'−'+v.a},{t:v.b,label:String(v.b)}]),
  antw:v=>v.a+v.b, eenheid:'graden',
  stappen:v=>[st(`Van −${v.a} naar 0: ${v.a} graden`,v.a),st(`Van 0 naar ${v.b}: ${v.b} graden`,v.b),st(`Samen: ${v.a+v.b} graden`,v.a+v.b)],
  fouten:v=>zonderGelijk(v.a+v.b,[[Math.abs(v.b-v.a),'Je deed '+v.b+' − '+v.a+'. Maar −'+v.a+' ligt onder nul: je moet eerst naar 0 en dan verder.'],[v.a+v.b+1,'Je telde de 0 twee keer.'],[v.b,'Je begon bij 0. Het begon onder nul.']]),
  anders:v=>`Kijk op de thermometer. Tel de streepjes van −${v.a} omhoog tot ${v.b}.`
});
L({id:'G04.deelsom',niv:4,dom:'G',sub:'bewerkingen',naam:'Delen door splitsen',
  uitleg:'Grote deelsommen splits je in handige stukken. 96 : 4 = 80 : 4 + 16 : 4 = 20 + 4 = 24.',
  gen(r){ let d,q; do{ d=r.int(3,8); q=r.int(12,29) }while(d*q>200); const n=d*q, s=d*10*Math.floor(q/10); return {d,q,n,s,k:kind(r),m:r.pick(['stickers','kaartjes','knikkers','punaises'])} },
  vraag:v=>`${v.k} verdeelt ${v.n} ${v.m} eerlijk over ${v.d} vriendjes. Hoeveel ${v.m} krijgt ieder?`,
  antw:v=>v.q,
  stappen:v=>[st(`${v.n} = ${v.s} + ${v.n-v.s}`),st(`${v.s} : ${v.d} = ${v.s/v.d}`,v.s/v.d),st(`${v.n-v.s} : ${v.d} = ${(v.n-v.s)/v.d}`,(v.n-v.s)/v.d),st(`${v.s/v.d} + ${(v.n-v.s)/v.d} = ${v.q}`,v.q)],
  fouten:v=>zonderGelijk(v.q,[[v.s/v.d,'Je deelde alleen het eerste stuk ('+v.s+'). De rest moet ook verdeeld worden.'],[v.n-v.d,'Je deed min. Eerlijk verdelen is delen.'],[v.q+1,'Controleer: '+(v.q+1)+' × '+v.d+' = '+(v.q+1)*v.d+', dat is te veel.']]),
  anders:v=>`Deel eerst ${v.s} (dat gaat makkelijk), dan de rest: ${v.n-v.s}.`
});
L({id:'M04.tijdsduur',niv:4,dom:'M',sub:'tijd',naam:'Hoe lang duurt het? Rekenen met de klok',
  uitleg:'Een uur heeft 60 minuten, niet 100. Reken in stappen: van 18:45 naar 19:00 is 15 minuten, van 19:00 naar 20:00 is 60, van 20:00 naar 20:10 is 10.',
  gen(r){ const u=r.int(9,18); let m,d; do{ m=r.pick([15,30,40,45,50]); d=r.pick([35,50,70,75,85,95,110]) }while(m+d<60); const e=u*60+m+d; return {u,m,d,eu:Math.floor(e/60),em:e%60,w:r.pick(['De film','Het voetbaltoernooi','De schoolvoorstelling','De zwemles'])} },
  vraag:v=>`${v.w} begint om ${v.u}:${String(v.m).padStart(2,'0')} en is om ${v.eu}:${String(v.em).padStart(2,'0')} afgelopen. Hoeveel minuten duurt het?`,
  antw:v=>v.d, eenheid:'minuten',
  stappen:v=>{ const tot=60-v.m, vol=(v.eu-v.u-1)*60; return [st(`${v.u}:${String(v.m).padStart(2,'0')} → ${v.u+1}:00 is ${tot} min`,tot),st(`${v.u+1}:00 → ${v.eu}:00 is ${vol} min`,vol),st(`${v.eu}:00 → ${v.eu}:${String(v.em).padStart(2,'0')} is ${v.em} min`,v.em),st(`${tot} + ${vol} + ${v.em} = ${v.d}`,v.d)] },
  fouten:v=>zonderGelijk(v.d,[[(v.eu*100+v.em)-(v.u*100+v.m),'Je rekende alsof een uur 100 minuten heeft. Een uur heeft 60 minuten.'],[v.d-60,'Je bent een uur vergeten.'],[(v.eu-v.u)*60,'Je keek alleen naar de uren.']]),
  anders:v=>({tekst:'Spring op een tijdlijn naar het volgende hele uur, dan per uur, dan de laatste minuten.',svg:FIG.klok(v.u,v.m)}),
  sab:v=>({intro:`${v.w} begint om ${v.u}:${String(v.m).padStart(2,'0')} en eindigt om ${v.eu}:${String(v.em).padStart(2,'0')}. Daan rekent uit hoelang het duurt.`,stappen:[`Ik haal de tijden van elkaar af.`,`${v.eu}${String(v.em).padStart(2,'0')} − ${v.u}${String(v.m).padStart(2,'0')} = ${(v.eu*100+v.em)-(v.u*100+v.m)}.`,`Het duurt ${(v.eu*100+v.em)-(v.u*100+v.m)} minuten.`],fout:1,juist:v.d,check:(v.eu*100+v.em)-(v.u*100+v.m),eenheid:'minuten',vraag:'Hoeveel minuten duurt het echt?',uitleg:'Klokken rekenen niet met 100 maar met 60 minuten per uur. Spring naar het hele uur en tel verder.',goed:[`Naar ${v.u+1}:00 is ${60-v.m} min`,`Dan nog ${(v.eu-v.u-1)*60+v.em} min`,`Samen ${v.d} minuten`]})
});
L({id:'M04.hoeken',niv:4,dom:'M',sub:'meetkunde',naam:'Hoeken: scherp, recht of stomp',
  uitleg:'Een rechte hoek is precies een hoek van een blad papier (90°). Kleiner is een scherpe hoek, groter een stompe hoek.',
  gen(r){ const g=r.pick([30,40,50,60,90,90,110,120,135,150]); return {g} },
  vraag:v=>`Wat voor hoek is dit?`,
  fig:v=>FIG.hoek(v.g),
  opties:v=>{ const s=v.g<90?'scherpe hoek':v.g===90?'rechte hoek':'stompe hoek'; return [[s,true]].concat(['scherpe hoek','rechte hoek','stompe hoek'].filter(x=>x!==s).map(x=>[x,false,x==='rechte hoek'?'Leg de hoek van een blad papier erop. Past hij precies? Dan is hij recht. Hier niet.':x==='scherpe hoek'?'Een scherpe hoek is kleiner dan de hoek van een blad papier. Deze is groter.':'Een stompe hoek is groter dan de hoek van een blad papier. Deze is kleiner.'])) },
  anders:v=>`Houd de hoek van een blad papier in de hoek. ${v.g<90?'De hoek is smaller dan het papier.':v.g===90?'Hij past precies.':'De hoek is wijder dan het papier.'}`
});
L({id:'B04.taxi',niv:4,dom:'B',sub:'formules',naam:'Rekenregel: vast bedrag plus per stuk',
  uitleg:'Bij veel prijzen betaal je een vast bedrag en dan nog per kilometer of per uur. Reken eerst het deel per stuk uit en tel dan het vaste bedrag erbij.',
  gen(r){ const [w,eh,vast,per]=r.pick([['Een taxirit','km',[3,4,5],[2,3]],['Een fiets huren','uur',[5,6,10],[2,3,4]],['Een feestje in de speeltuin','kind',[10,15,20],[4,5,6]]]); return {w,eh,v:r.pick(vast),p:r.pick(per),n:r.int(3,9)} },
  vraag:v=>`${v.w} kost € ${v.v} vast en dan nog € ${v.p} per ${v.eh}. Wat kost het voor ${v.n} ${v.eh==='kind'?'kinderen':v.eh}?`,
  antw:v=>v.v+v.p*v.n, eenheid:'€',
  stappen:v=>[st(`${v.n} × € ${v.p} = € ${v.n*v.p}`,v.n*v.p),st(`€ ${v.n*v.p} + € ${v.v} = € ${v.v+v.p*v.n}`,v.v+v.p*v.n)],
  fouten:v=>zonderGelijk(v.v+v.p*v.n,[[(v.v+v.p)*v.n,'Je deed het vaste bedrag ook '+v.n+' keer. Dat betaal je maar één keer.'],[v.p*v.n,'Je vergat het vaste bedrag van € '+v.v+'.'],[v.v*v.n+v.p,'Je verwisselde het vaste bedrag en het bedrag per '+v.eh+'.']]),
  anders:v=>`Maak een tabel: 1 ${v.eh} kost € ${v.v} + € ${v.p} = € ${v.v+v.p}. Bij elke ${v.eh} erbij komt er € ${v.p} bij.`,
  sab:v=>({intro:`${v.w} kost € ${v.v} vast en € ${v.p} per ${v.eh}. Lotte rekent de prijs voor ${v.n} uit.`,stappen:[`Vast + per ${v.eh} = € ${v.v} + € ${v.p} = € ${v.v+v.p}.`,`Dat ${v.n} keer: ${v.n} × € ${v.v+v.p} = € ${(v.v+v.p)*v.n}.`,`Het kost € ${(v.v+v.p)*v.n}.`],fout:1,juist:v.v+v.p*v.n,check:(v.v+v.p)*v.n,eenheid:'€',vraag:'Wat kost het echt?',uitleg:'Het vaste bedrag betaal je maar één keer. Alleen het bedrag per '+v.eh+' doe je '+v.n+' keer.',goed:[`${v.n} × € ${v.p} = € ${v.n*v.p}`,`€ ${v.n*v.p} + € ${v.v} = € ${v.v+v.p*v.n}`]})
});
L({id:'B04.gemiddelde',niv:4,dom:'B',sub:'statistiek',naam:'Het gemiddelde: eerlijk verdelen',
  uitleg:'Het gemiddelde vind je zo: tel alles op en deel door hoeveel getallen er zijn. Het is alsof je alles eerlijk verdeelt.',
  gen(r){ let w; do{ w=Array.from({length:r.pick([3,4])},()=>r.int(2,12)) }while(w.reduce((a,b)=>a+b,0)%w.length!==0||new Set(w).size<2); return {w,k:kind(r),c:r.pick(['punten bij een spelletje','doelpunten per wedstrijd','bladzijden lezen per dag'])} },
  vraag:v=>`${v.k} houdt bij: ${v.c}. Dat is ${v.w.slice(0,-1).join(', ')} en ${v.w[v.w.length-1]}. Wat is het gemiddelde?`,
  fig:v=>FIG.staaf(v.w.map((x,i)=>String(i+1)),v.w,{ymax:12,ys:2}),
  antw:v=>v.w.reduce((a,b)=>a+b,0)/v.w.length,
  stappen:v=>{ const s=v.w.reduce((a,b)=>a+b,0); return [st(`${v.w.join(' + ')} = ${s}`,s),st(`${s} : ${v.w.length} = ${s/v.w.length}`,s/v.w.length)] },
  fouten:v=>{ const s=v.w.reduce((a,b)=>a+b,0); return zonderGelijk(s/v.w.length,[[s,'Dat is het totaal. Deel nog door het aantal getallen ('+v.w.length+').'],[Math.max(...v.w)-Math.min(...v.w),'Dat is het verschil tussen grootste en kleinste. Het gemiddelde is: alles samen, gedeeld door het aantal.'],[rondaf(s/(v.w.length-1),1),'Je deelde door één te weinig. Er zijn '+v.w.length+' getallen.'],[(v.w[0]+v.w[v.w.length-1])/2,'Je nam alleen het eerste en het laatste getal.']]) },
  anders:v=>`Maak de staven even hoog: haal van de hoge staven af en geef het aan de lage. Hoe hoog worden ze dan allemaal?`
});

// ================= NIVEAU 5 =================
L({id:'G05.kommavergelijk',niv:5,dom:'G',sub:'komma',naam:'Kommagetallen vergelijken',
  uitleg:'Vergelijk kommagetallen cijfer voor cijfer, van links naar rechts. Maak ze even lang: 0,5 = 0,500 en 0,45 = 0,450. Dan zie je dat 0,5 groter is.',
  gen(r){ const s=r.pick([['0,5','0,45','0,125','0,09'],['0,8','0,75','0,625','0,08'],['1,3','1,25','1,175','1,05'],['2,6','2,55','2,456','2,06'],['0,7','0,65','0,666','0,07']]); return {s,volg:r.shuffle(s.slice())} },
  vraag:v=>`Welk getal is het grootst? ${v.volg.join('  ·  ')}`,
  opties:v=>[[v.s[0],true],[v.s[2],false,'Meer cijfers achter de komma betekent niet groter. Maak ze even lang: '+v.s[0]+'00 is groter dan '+v.s[2]+'.'],[v.s[1],false,'Kijk naar het eerste cijfer achter de komma: daar wint '+v.s[0]+'.'],[v.s[3],false,'Bij '+v.s[3]+' staat er een 0 direct achter de komma. Dat is heel weinig.']],
  anders:v=>`Denk aan geld of meters: ${v.s[0]} is ${v.s[0].split(',')[1]}0 cent achter de komma, ${v.s[1]} is ${v.s[1].split(',')[1]} cent.`
});
L({id:'G05.negatief',niv:5,dom:'G',sub:'negatief',naam:'Rekenen onder nul',negatief:true,
  uitleg:'Onder nul geldt: hoe kouder, hoe groter het getal achter de min. Is het −4 °C en wordt het 7 graden kouder, dan ga je 7 stappen omlaag: −11 °C.',
  gen(r){ const a=r.int(1,9),b=r.int(2,9),op=r.pick(['kouder','warmer']); return {a,b,op,w:r.pick(['Op de berg','In de vriezer','In Lapland','Op het ijs'])} },
  vraag:v=>`${v.w} is het −${v.a} °C. Het wordt ${v.b} graden ${v.op}. Hoeveel graden is het dan?`,
  antw:v=>v.op==='kouder'?-v.a-v.b:-v.a+v.b, eenheid:'°C',
  stappen:v=>v.op==='kouder'?[st(`−${v.a} − ${v.b}`),st(`= −${v.a+v.b}`,-v.a-v.b)]:[st(`−${v.a} + ${v.b}`),st(`= ${v.b-v.a<0?'−'+(v.a-v.b):v.b-v.a}`,v.b-v.a)],
  fouten:v=>{ const g=v.op==='kouder'?-v.a-v.b:-v.a+v.b; return zonderGelijk(g,v.op==='kouder'?[[v.b-v.a,'Kouder betekent omlaag. Je ging omhoog.'],[v.a+v.b,'Je vergat het minteken. Onder nul is min.'],[-(Math.abs(v.b-v.a)),'Je deed '+v.b+' − '+v.a+'. Vanaf −'+v.a+' ga je nog verder omlaag.']]:[[-v.a-v.b,'Warmer betekent omhoog. Je ging omlaag.'],[v.a+v.b,'Je telde '+v.a+' en '+v.b+' op. Maar je begint onder nul.'],[-(v.b-v.a),'Let op het teken: kom je boven nul of blijf je eronder?']]) },
  fig:v=>FIG.thermo(-20,10,[{t:-v.a,label:'−'+v.a}]),
  anders:v=>`Kijk op de thermometer. Begin bij −${v.a} en tel ${v.b} streepjes ${v.op==='kouder'?'omlaag':'omhoog'}.`,
  sab:v=>({intro:`${v.w} is het −${v.a} °C. Het wordt ${v.b} graden ${v.op}. Mohammed rekent het uit.`,stappen:[`Ik begin bij −${v.a}.`,v.op==='kouder'?`${v.b} kouder: ${v.b} − ${v.a} = ${v.b-v.a<0?'−'+(v.a-v.b):v.b-v.a}.`:`${v.b} warmer: −${v.a} − ${v.b} = −${v.a+v.b}.`,`Het is dan ${v.op==='kouder'?(v.b-v.a<0?'−'+(v.a-v.b):v.b-v.a):'−'+(v.a+v.b)} °C.`],fout:1,juist:v.op==='kouder'?-v.a-v.b:v.b-v.a,check:v.op==='kouder'?v.b-v.a:-v.a-v.b,eenheid:'°C',vraag:'Hoeveel graden is het echt?',uitleg:v.op==='kouder'?'Kouder is omlaag op de thermometer: daar wordt het getal onder nul groter.':'Warmer is omhoog op de thermometer.',goed:[v.op==='kouder'?`−${v.a} − ${v.b} = −${v.a+v.b}`:`−${v.a} + ${v.b} = ${v.b-v.a<0?'−'+(v.a-v.b):v.b-v.a}`]})
});
L({id:'V05.schaal',niv:5,dom:'V',sub:'schaal',naam:'Schaal 1 : 50.000 op de wandelkaart',
  uitleg:'Schaal 1 : 50.000 betekent: 1 cm op de kaart is 50.000 cm in het echt. Dat is 500 m, of 0,5 km. Streep nullen weg: cm → m is : 100, m → km is : 1000.',
  gen(r){ const s=r.pick([10000,25000,50000,100000]); const c=r.pick(s===10000?[5,10,15]:s===25000?[2,4,6,8]:[2,3,4,5,6,7]); return {s,c,w:r.pick(['de wandelroute','de fietstocht','het pad langs het meer','de route naar de uitkijktoren'])} },
  vraag:v=>`Een kaart heeft schaal 1 : ${nl(v.s)}. Op de kaart is ${v.w} ${v.c} cm lang. Hoeveel km is dat in het echt?`,
  antw:v=>v.c*v.s/100000, eenheid:'km', dec:2,
  stappen:v=>[st(`1 cm = ${nl(v.s)} cm = ${nl(v.s/100)} m`,v.s/100),st(`${v.c} cm → ${nl(v.c*v.s/100)} m`,v.c*v.s/100),st(`${nl(v.c*v.s/100)} m = ${nl(v.c*v.s/100000)} km`,v.c*v.s/100000)],
  fouten:v=>[[v.c*v.s,'Dat is in centimeters. Reken om naar km: : 100.000.'],[v.c*v.s/100,'Dat is in meters. Nog : 1000 voor km.'],[v.c*v.s/10000,'Er is een nul te weinig weggestreept. 1 km = 100.000 cm.']],
  anders:v=>`Onthoud: 1 : 100.000 betekent 1 cm = 1 km. Bij 1 : ${nl(v.s)} is 1 cm dus ${nl(v.s/100000)} km.`,
  sab:v=>({intro:`Schaal 1 : ${nl(v.s)}. Op de kaart is ${v.w} ${v.c} cm. Zoë rekent het om naar km.`,stappen:[`${v.c} × ${nl(v.s)} = ${nl(v.c*v.s)} cm.`,`Van cm naar km deel ik door 1000: ${nl(v.c*v.s/1000)} km.`,`De route is ${nl(v.c*v.s/1000)} km.`],fout:1,juist:v.c*v.s/100000,check:v.c*v.s/1000,eenheid:'km',vraag:'Hoeveel km is het echt?',uitleg:'Van cm naar m is : 100, van m naar km is : 1000. Samen : 100.000.',goed:[`${nl(v.c*v.s)} cm : 100 = ${nl(v.c*v.s/100)} m`,`${nl(v.c*v.s/100)} m : 1000 = ${nl(v.c*v.s/100000)} km`]})
});
L({id:'M05.aquarium',niv:5,dom:'M',sub:'inhoud',naam:'Inhoud van een bak in liters',
  uitleg:'Inhoud = lengte × breedte × hoogte. Reken in dm: 1 dm³ = 1 liter. Dus 50 cm × 30 cm × 40 cm = 5 × 3 × 4 dm = 60 liter.',
  gen(r){ return {l:r.pick([40,50,60,80,100]),b:r.pick([20,30,40]),h:r.pick([20,30,40,50]),d:r.pick(['Een aquarium','Een plantenbak','Een zandbak voor binnen','Een opbergbak'])} },
  vraag:v=>`${v.d} is ${v.l} cm lang, ${v.b} cm breed en ${v.h} cm hoog. Hoeveel liter past erin?`,
  antw:v=>v.l*v.b*v.h/1000, eenheid:'liter',
  stappen:v=>[st(`In dm: ${v.l/10} × ${v.b/10} × ${v.h/10}`),st(`= ${v.l*v.b*v.h/1000} dm³`,v.l*v.b*v.h/1000),st(`1 dm³ = 1 liter, dus ${v.l*v.b*v.h/1000} liter`,v.l*v.b*v.h/1000)],
  fouten:v=>[[v.l*v.b*v.h,'Dat is in cm³. Een liter is 1000 cm³.'],[v.l*v.b*v.h/100,'Een liter is 1000 cm³, niet 100.'],[(v.l+v.b+v.h),'Je telde op. Inhoud is lengte × breedte × hoogte.']],
  anders:v=>`Reken eerst om naar decimeter: ${v.l} cm = ${v.l/10} dm. Een kubus van 1 dm bij 1 dm bij 1 dm is precies 1 liter.`
});
L({id:'M05.draaien',niv:5,dom:'M',sub:'meetkunde',naam:'Graden: draaien met de klok',
  uitleg:'Een heel rondje is 360°. De klok heeft 12 uren, dus elke uurstap van de grote wijzer is 360 : 12 = 30°. Een kwartslag is 90°.',
  gen(r){ return {k:r.pick([1,2,3,4,5,6,8,9]),t:r.pick(['grote wijzer','draaimolen'])} },
  vraag:v=>v.t==='grote wijzer'?`De grote wijzer van een klok draait van de 12 naar de ${v.k*1}. Hoeveel graden is dat?`:`Een draaimolen heeft 12 paardjes op gelijke afstand. Hij draait ${v.k} paardjes verder. Hoeveel graden is dat?`,
  fig:v=>v.t==='grote wijzer'?FIG.klok(0,v.k*5):'',
  antw:v=>v.k*30, eenheid:'graden',
  stappen:v=>[st(`360 : 12 = 30 graden per stap`,30),st(`${v.k} × 30 = ${v.k*30}`,v.k*30)],
  fouten:v=>zonderGelijk(v.k*30,[[v.k*5,'Dat zijn de minuten. Gevraagd is het aantal graden: 30 per stap.'],[v.k*60,'Je nam 60 per stap. Een rondje is 360°, dat zijn 12 stappen van 30°.'],[v.k*36,'Je deelde 360 door 10. Er zijn 12 stappen.']]),
  anders:v=>`Een kwartslag (van 12 naar 3) is 90°. Dat is 3 stappen, dus één stap is 30°.`
});
L({id:'B05.gemiddelde',niv:5,dom:'B',sub:'statistiek',naam:'Gemiddelde, en een getal erbij',
  uitleg:'Gemiddelde = totaal : aantal. Wil je weten wat er nog nodig is voor een bepaald gemiddelde? Reken eerst uit welk totaal daarbij hoort.',
  gen(r){ let w,g; do{ w=Array.from({length:4},()=>r.pick([5,5.5,6,6.5,7,7.5,8,8.5,9])); g=r.pick([6.5,7,7.5]) }while(g*5-w.reduce((a,b)=>a+b,0)<4||g*5-w.reduce((a,b)=>a+b,0)>10); return {w,g,k:kind(r)} },
  vraag:v=>`${v.k} heeft voor vier toetsen de cijfers ${v.w.map(nl).slice(0,3).join('; ')} en ${nl(v.w[3])}. ${v.k} wil na de vijfde toets gemiddeld een ${nl(v.g)} staan. Welk cijfer is daarvoor nodig?`,
  antw:v=>rondaf(v.g*5-v.w.reduce((a,b)=>a+b,0),2), dec:1,
  stappen:v=>{ const s=v.w.reduce((a,b)=>a+b,0); return [st(`Nodig totaal: 5 × ${nl(v.g)} = ${nl(v.g*5)}`,v.g*5),st(`Nu: ${v.w.map(nl).join(' + ')} = ${nl(s)}`,s),st(`${nl(v.g*5)} − ${nl(s)} = ${nl(v.g*5-s)}`,rondaf(v.g*5-s,2))] },
  fouten:v=>{ const s=v.w.reduce((a,b)=>a+b,0); return zonderGelijk(rondaf(v.g*5-s,2),[[v.g,'Een '+nl(v.g)+' halen is alleen genoeg als je nu al precies '+nl(v.g)+' gemiddeld staat.'],[rondaf(2*v.g-s/4,2),'Je rekende alsof de nieuwe toets net zoveel telt als de vier oude samen.'],[rondaf(s/4,2),'Dat is je gemiddelde nu. De vraag is welk cijfer je nog nodig hebt.']]) },
  anders:v=>`Bij een gemiddelde van ${nl(v.g)} over 5 toetsen hoort samen ${nl(v.g*5)} punten. Hoeveel heb je al, en hoeveel mist er nog?`
});
L({id:'X5.traktatie',niv:5,dom:'G',sub:'bewerkingen',naam:'Toetsopgave: genoeg kopen voor een traktatie',ctx:true,
  uitleg:'In toetsopgaven moet je vaak naar boven afronden: je kunt geen halve zak kopen. Reken uit hoeveel je nodig hebt en kijk dan hoeveel verpakkingen dat worden.',
  gen(r){ let k,p,z; do{ k=r.int(22,31); p=r.pick([2,3]); z=r.pick([10,12,15,20]) }while((k*p)%z===0); return {k,p,z,pr:r.pick([1.49,1.79,1.89,2.25,2.49]),n:kind(r),d:r.pick(['mini-koekjes','zuurtjes','minirozijntjes','snoepjes'])} },
  vraag:v=>`${v.n} trakteert in de klas. Er zijn ${v.k} kinderen en iedereen krijgt ${v.p} ${v.d}. In een zak zitten ${v.z} ${v.d} en een zak kost ${eur(v.pr)}. Hoeveel moet ${v.n} minstens betalen?`,
  antw:v=>rondaf(Math.ceil(v.k*v.p/v.z)*v.pr,2), eenheid:'€',
  stappen:v=>[st(`${v.k} × ${v.p} = ${v.k*v.p} ${v.d}`,v.k*v.p),st(`${v.k*v.p} : ${v.z} = ${nl(rondaf(v.k*v.p/v.z,2))}, dus ${Math.ceil(v.k*v.p/v.z)} zakken`,Math.ceil(v.k*v.p/v.z)),st(`${Math.ceil(v.k*v.p/v.z)} × ${eur(v.pr)} = ${eur(Math.ceil(v.k*v.p/v.z)*v.pr)}`,rondaf(Math.ceil(v.k*v.p/v.z)*v.pr,2))],
  fouten:v=>zonderGelijk(rondaf(Math.ceil(v.k*v.p/v.z)*v.pr,2),[[rondaf(Math.floor(v.k*v.p/v.z)*v.pr,2),'Je rondde naar beneden af. Dan heb je te weinig: er moeten nog een paar kinderen iets krijgen.'],[rondaf(v.k*v.p/v.z*v.pr,2),'Je kunt geen deel van een zak kopen. Rond af naar hele zakken, naar boven.'],[rondaf(Math.ceil(v.k/v.z)*v.pr,2),'Iedereen krijgt '+v.p+' '+v.d+'. Reken eerst uit hoeveel je er in totaal nodig hebt.']]),
  anders:v=>`Je hebt ${v.k*v.p} ${v.d} nodig. Hoeveel zakken van ${v.z} zijn dat? Rond naar boven af: een zak te weinig is niet genoeg.`
});

// ===== Uitbreiding niveau 6 t/m 12: onderdelen die per niveau nog ontbraken =====
// Elk leerdoel heeft afleiders met een echte denkfout. Toetsopgaven (ctx) lijken op de doorstroomtoets en de rekentoets.

// ================= NIVEAU 6 (groep 8, 1S) =================
L({id:'G06.midden',niv:6,dom:'G',sub:'getalbegrip',naam:'Welk getal ligt precies in het midden?',
  uitleg:'Het midden tussen twee getallen vind je door ze op te tellen en te delen door 2. Of: neem de helft van het verschil en tel die bij het kleinste getal op.',
  gen(r){ const s=r.pick([[1,0.1],[1,0.5],[10,1],[100,10]]); let a,b; do{ a=r.int(2,40)*s[1]; b=a+r.int(1,12)*2*s[1] }while(b===a); return {a:rondaf(a,2),b:rondaf(b,2)} },
  vraag:v=>`Welk getal ligt op de getallenlijn precies in het midden tussen ${nl(v.a)} en ${nl(v.b)}?`,
  fig:v=>FIG.lijn(v.a,v.b,rondaf((v.b-v.a)/2,4),[{x:v.a,label:nl(v.a)},{x:v.b,label:nl(v.b)},{x:(v.a+v.b)/2,label:'?',k:'b'}],100),
  antw:v=>rondaf((v.a+v.b)/2,4),
  stappen:v=>[st(`Verschil: ${nl(v.b)} − ${nl(v.a)} = ${nl(rondaf(v.b-v.a,4))}`,rondaf(v.b-v.a,4)),st(`Helft daarvan: ${nl(rondaf((v.b-v.a)/2,4))}`,rondaf((v.b-v.a)/2,4)),st(`${nl(v.a)} + ${nl(rondaf((v.b-v.a)/2,4))} = ${nl(rondaf((v.a+v.b)/2,4))}`,rondaf((v.a+v.b)/2,4))],
  fouten:v=>[[rondaf((v.b-v.a)/2,4),'Dat is de helft van het verschil. Tel die nog bij '+nl(v.a)+' op.'],[rondaf(v.a+v.b,4),'Je telde op, maar vergat te delen door 2.'],[rondaf(v.b-v.a,4),'Dat is de afstand tussen de getallen, niet het midden.']],
  anders:v=>`Ga vanaf ${nl(v.a)} en vanaf ${nl(v.b)} even grote stappen naar elkaar toe tot je elkaar raakt.`
});
L({id:'G06.rood',niv:6,dom:'G',sub:'negatief',naam:'Rood staan: negatieve bedragen',negatief:true,
  uitleg:'Sta je rood, dan heb je een negatief saldo: je hebt geld geleend van de bank. € −15 en je stort € 40: eerst 15 terug naar 0, dan blijft er 25 over.',
  gen(r){ const a=r.int(5,60),b=r.int(10,90),op=r.pick(['storten','betalen']); return {a,b,op,d:r.pick(['een concertkaartje','nieuwe oordopjes','een treinkaartje','een cadeau'])} },
  vraag:v=>v.op==='storten'?`Je saldo is € −${v.a}: je staat rood. Je krijgt € ${v.b} op je rekening. Wat is je saldo dan?`:`Je saldo is € −${v.a}: je staat al rood. Je betaalt € ${v.b} voor ${v.d}. Wat is je saldo dan?`,
  antw:v=>v.op==='storten'?v.b-v.a:-v.a-v.b, eenheid:'€',
  stappen:v=>v.op==='storten'?[st(`−${v.a} + ${v.b}`),st(`= ${v.b-v.a<0?'−'+(v.a-v.b):v.b-v.a}`,v.b-v.a)]:[st(`−${v.a} − ${v.b}`),st(`= −${v.a+v.b}`,-v.a-v.b)],
  fouten:v=>v.op==='storten'?[[v.a+v.b,'Je telde het rood staan erbij. Dat geld moet je juist eerst terugbetalen.'],[v.a-v.b,'Let op het teken: kom je boven 0 of blijf je eronder?'],[-v.a-v.b,'Je trok het bedrag af. Er komt geld bij.']]:[[v.b-v.a,'Je telde het bedrag op. Betalen gaat eraf.'],[-(Math.abs(v.b-v.a)),'Je trok de bedragen van elkaar af. Je staat al rood: het wordt nog meer min.'],[v.a+v.b,'Het saldo is negatief: vergeet het minteken niet.']],
  anders:v=>`Denk aan een thermometer of getallenlijn. Begin bij −${v.a} en ga ${v.b} stappen ${v.op==='storten'?'naar rechts':'naar links'}.`
});
L({id:'V06.procentstijging',niv:6,dom:'V',sub:'pverandering',naam:'Hoeveel procent duurder?',verwar:['V2.procent'],
  uitleg:'Procent erbij reken je altijd uit ten opzichte van de oude prijs. Van € 20 naar € 25 is € 5 erbij. 5 van de 20 is 25%.',
  gen(r){ let o,p; do{ o=r.pick([4,8,10,12,20,40,50,80]); p=r.pick([10,20,25,50,75,100]) }while((o*p)%100); return {o,p,n:o*(100+p)/100,d:r.pick(['Een bioscoopkaartje','Een zak chips','Een abonnement op een app','Een pizza'])} },
  vraag:v=>`${v.d} kostte eerst ${eur(v.o)}. Nu kost het ${eur(v.n)}. Met hoeveel procent is de prijs gestegen?`,
  antw:v=>v.p, eenheid:'%',
  stappen:v=>[st(`Erbij: ${eur(v.n)} − ${eur(v.o)} = ${eur(v.n-v.o)}`,v.n-v.o),st(`${nl(v.n-v.o)} van de ${nl(v.o)} = ${nl(v.n-v.o)} : ${nl(v.o)} = ${nl((v.n-v.o)/v.o)}`,(v.n-v.o)/v.o),st(`${nl((v.n-v.o)/v.o)} = ${v.p}%`,v.p)],
  fouten:v=>[[rondaf((v.n-v.o)/v.n*100,1),'Je deelde door de nieuwe prijs. Een stijging vergelijk je met de oude prijs.'],[rondaf(v.n-v.o,2),'Dat is hoeveel euro erbij kwam, niet hoeveel procent.'],[rondaf(v.n/v.o*100,1),'Dat is de nieuwe prijs in procenten van de oude. Trek er 100% vanaf.']],
  anders:v=>`Maak een verhoudingstabel: ${eur(v.o)} is 100%. Hoeveel procent hoort bij ${eur(v.n-v.o)}?`,
  tabel:v=>({kop:['euro','procent'],rijen:[[v.o,100],[v.n-v.o,v.p]],leeg:[[1,1]]}),
  sab:v=>({intro:`${v.d} ging van ${eur(v.o)} naar ${eur(v.n)}. Sem rekent uit hoeveel procent duurder.`,stappen:[`Erbij: ${eur(v.n-v.o)}.`,`${nl(v.n-v.o)} : ${nl(v.n)} = ${nl(rondaf((v.n-v.o)/v.n,4))}.`,`Dat is ${nl(rondaf((v.n-v.o)/v.n*100,1))}%.`],fout:1,juist:v.p,check:rondaf((v.n-v.o)/v.n*100,1),eenheid:'%',vraag:'Met hoeveel procent steeg de prijs echt?',uitleg:'Sem deelde door de nieuwe prijs. Bij een stijging deel je door de oude prijs: die is 100%.',goed:[`${nl(v.n-v.o)} : ${nl(v.o)} = ${nl((v.n-v.o)/v.o)}`,`${v.p}%`]})
});
L({id:'M06.hoeken',niv:6,dom:'M',sub:'meetkunde',naam:'Hoeken uitrekenen: recht en gestrekt',
  uitleg:'Een rechte hoek is 90°, een gestrekte hoek (een rechte lijn) is 180°, een heel rondje is 360°. Weet je een deel, dan trek je dat af van het geheel.',
  gen(r){ const t=r.pick([90,180,360]); const a=t===90?r.int(15,75):t===180?r.int(25,155):r.int(100,300); return {t,a} },
  vraag:v=>v.t===90?`Een rechte hoek wordt door een lijn in twee hoeken verdeeld. De ene hoek is ${v.a}°. Hoe groot is de andere?`:v.t===180?`Twee hoeken liggen naast elkaar op een rechte lijn. De ene is ${v.a}°. Hoe groot is de andere?`:`Een wijzer draait een heel rondje. Hij heeft al ${v.a}° gedraaid. Hoeveel graden moet hij nog?`,
  fig:v=>v.t===90?FIG.hoek(90).replace('</svg>',`<line x1="70" y1="170" x2="${(70+150*Math.cos(v.a*Math.PI/180)).toFixed(1)}" y2="${(170-150*Math.sin(v.a*Math.PI/180)).toFixed(1)}" stroke="var(--acc)" stroke-width="3" stroke-dasharray="6 4"/></svg>`):'',
  antw:v=>v.t-v.a, eenheid:'graden',
  stappen:v=>[st(`Samen is het ${v.t}°`,v.t),st(`${v.t} − ${v.a} = ${v.t-v.a}`,v.t-v.a)],
  fouten:v=>[[v.t===90?180-v.a:v.t===180?(v.a<90?90-v.a:360-v.a):Math.abs(180-v.a),v.t===90?'Een rechte hoek is 90°, niet 180°.':v.t===180?'Een rechte lijn is 180°, niet 90°.':'Een heel rondje is 360°.'],[v.a,'Dat is de hoek die je al weet.'],[v.t+v.a,'Je telde op. Je zoekt wat er nog over is.']],
  anders:v=>`Denk aan de klok: een kwartslag is 90°, een halve slag 180°, een hele slag 360°.`
});
L({id:'X6.zwemabonnement',niv:6,dom:'G',sub:'bewerkingen',naam:'Toetsopgave: wanneer is een abonnement voordeliger?',ctx:true,
  uitleg:'Vergelijk de kosten: hoe vaak moet je gaan voordat het abonnement goedkoper is dan losse kaartjes? Deel de prijs van het abonnement door de prijs van één kaartje en kijk dan goed of je naar boven moet afronden.',
  gen(r){ let p,a; do{ p=r.pick([3.5,4,4.5,5,5.5,6.25]); a=r.pick([45,59,75,89,99,120]) }while(Math.abs(a/p-Math.round(a/p))<1e-9); return {p,a,w:r.pick(['zwembad','klimhal','ijsbaan'])} },
  vraag:v=>`${bron('🎟️ Prijzen '+v.w,`<p>Los kaartje: <b>${eur(v.p)}</b></p><p>Seizoensabonnement (onbeperkt): <b>${eur(v.a)}</b></p><p class="bronvoet">Kinderen tot 4 jaar gratis · Groepskorting op aanvraag</p>`)}Vanaf hoeveel keer gaan is het abonnement goedkoper dan losse kaartjes?`,
  antw:v=>Math.floor(v.a/v.p)+1,
  stappen:v=>[st(`${eur(v.a)} : ${eur(v.p)} = ${nl(rondaf(v.a/v.p,2))}`,rondaf(v.a/v.p,2)),st(`${Math.floor(v.a/v.p)} keer kost ${eur(Math.floor(v.a/v.p)*v.p)}: nog goedkoper dan het abonnement`,Math.floor(v.a/v.p)),st(`Vanaf ${Math.floor(v.a/v.p)+1} keer is het abonnement goedkoper`,Math.floor(v.a/v.p)+1)],
  fouten:v=>[[Math.floor(v.a/v.p),'Bij '+Math.floor(v.a/v.p)+' keer zijn losse kaartjes nog goedkoper ('+eur(Math.floor(v.a/v.p)*v.p)+').'],[rondaf(v.a/v.p,1),'Je kunt geen deel van een keer gaan. Rond af op een heel aantal keer.'],[Math.round(v.a-v.p),'Je trok de prijzen van elkaar af. Je moet delen.']],
  anders:v=>`Maak een tabel: 1 keer ${eur(v.p)}, 10 keer ${eur(10*v.p)}, … Wanneer kom je boven ${eur(v.a)}?`
});

// ================= NIVEAU 7 (1F/2F) =================
L({id:'G07.ordenen',niv:7,dom:'G',sub:'getalbegrip',naam:'Breuk, kommagetal en procent: welke is het grootst?',
  uitleg:'Maak alles hetzelfde soort getal, bijvoorbeeld een kommagetal: 3/8 = 0,375 en 35% = 0,35. Dan kun je ze makkelijk vergelijken.',
  gen(r){ return {s:r.pick([['0,4','3/8','35%','0,38'],['2/3','0,6','65%','0,606'],['0,8','3/4','78%','0,79'],['45%','2/5','0,44','0,405'],['0,63','5/8','61%','0,62'],['7/10','0,68','69%','0,695']])} },
  vraag:v=>`Welk getal is het grootst?`,
  opties:v=>[[v.s[0],true]].concat(v.s.slice(1).map(x=>[x,false,x.includes('/')?'Reken de breuk om naar een kommagetal: deel de teller door de noemer. '+x+' = '+nl(rondaf(+x.split('/')[0]/+x.split('/')[1],3))+'.':x.includes('%')?'Procent is een deel van 100: '+x+' = '+nl(parseFloat(x)/100)+'.':'Vergelijk cijfer voor cijfer na de komma. Meer cijfers betekent niet groter.'])),
  anders:v=>`Schrijf alles als kommagetal met 3 cijfers achter de komma en vergelijk dan.`
});
L({id:'V07.procentdaling',niv:7,dom:'V',sub:'pverandering',naam:'Hoeveel procent minder?',rm:true,verwar:['V3.hoeveelprocent'],
  uitleg:'Bij een daling deel je het verschil door het oude aantal: dat is 100%. Van 240 naar 180 is 60 minder. 60 : 240 = 0,25 = 25%.',
  gen(r){ const o=r.pick([80,120,200,240,400,500,800]); const p=r.pick([10,15,20,25,30,40,60]); return {o,p,n:o*(100-p)/100,c:r.pick(['leden van de hockeyclub','bezoekers van de bibliotheek','verkochte cd’s','kranten in de brievenbus'])} },
  vraag:v=>`Het aantal ${v.c} daalde van ${nl(v.o)} naar ${nl(v.n)}. Met hoeveel procent daalde het aantal?`,
  antw:v=>v.p, eenheid:'%',
  stappen:v=>[st(`Afname: ${nl(v.o)} − ${nl(v.n)} = ${nl(v.o-v.n)}`,v.o-v.n),st(`${nl(v.o-v.n)} : ${nl(v.o)} = ${nl((v.o-v.n)/v.o)}`,(v.o-v.n)/v.o),st(`= ${v.p}%`,v.p)],
  fouten:v=>[[rondaf((v.o-v.n)/v.n*100,1),'Je deelde door het nieuwe aantal. Deel door het oude aantal: dat was 100%.'],[v.o-v.n,'Dat is hoeveel minder, niet hoeveel procent.'],[100-v.p,'Dat is hoeveel procent er nog over is. De vraag is de daling.']],
  anders:v=>`Verhoudingstabel: ${nl(v.o)} is 100%. Hoeveel procent is ${nl(v.o-v.n)}?`
});
L({id:'V07.rente',niv:7,dom:'V',sub:'groei',naam:'Rente op rente: twee jaar sparen',rm:true,
  uitleg:'Rente komt elk jaar bij het bedrag dat er dan staat. Na het eerste jaar krijg je dus ook rente over de rente. Reken jaar voor jaar, of vermenigvuldig met de groeifactor: 2% rente is × 1,02.',
  gen(r){ return {b:r.pick([200,500,800,1000,1500,2000]),p:r.pick([2,3,4,5]),j:r.pick([2,2,3])} },
  vraag:v=>`Je zet ${eur(v.b)} op een spaarrekening met ${v.p}% rente per jaar. Je laat de rente op de rekening staan. Hoeveel staat er na ${v.j} jaar op? Rond af op centen.`,
  antw:v=>rondaf(v.b*(1+v.p/100)**v.j,2), eenheid:'€',
  stappen:v=>{ const l=[]; let x=v.b; for(let i=1;i<=v.j;i++){ const n=rondaf(x*(1+v.p/100),6); l.push(st(`Jaar ${i}: ${nl(rondaf(x,2))} × ${nl(1+v.p/100)} = ${nl(rondaf(n,2))}`,rondaf(n,2))); x=n } return l },
  fouten:v=>[[rondaf(v.b*(1+v.p*v.j/100),2),'Je kreeg elk jaar rente over alleen het beginbedrag. De rente groeit mee.'],[rondaf(v.b*v.p*v.j/100,2),'Dat is alleen de rente. De vraag is hoeveel er in totaal staat.'],[rondaf(v.b*(1+v.p/100),2),'Dat is na 1 jaar.']],
  anders:v=>`Na 1 jaar: ${eur(v.b)} × ${nl(1+v.p/100)}. Neem dat nieuwe bedrag en doe het nog een keer${v.j>2?', en nog een keer':''}.`
});
L({id:'M07.reistijd',niv:7,dom:'M',sub:'tijd',naam:'Reistijd in minuten',rm:true,verwar:['V3.snelheid'],
  uitleg:'Tijd = afstand : snelheid. Je krijgt dan uren als kommagetal. 1,2 uur is niet 1 uur en 20 minuten: 0,2 uur = 0,2 × 60 = 12 minuten.',
  gen(r){ let km,s; do{ s=r.pick([12,15,18,20,24,30,45,60,80]); km=r.pick([3,6,8,9,10,12,15,18,24,27,30,36,40,45,50,60,72,90]) }while((km*60)%s||km/s<0.4||km/s>2.5||(km*60/s)%60===0); return {km,s,w:s<=24?'fietst':s<=45?'rijdt met de scooter':'rijdt met de auto'} },
  vraag:v=>`Je ${v.w} ${v.km} km met een gemiddelde snelheid van ${v.s} km/u. Hoeveel minuten ben je onderweg?`,
  antw:v=>v.km*60/v.s, eenheid:'minuten',
  stappen:v=>[st(`${v.km} : ${v.s} = ${nl(rondaf(v.km/v.s,4))} uur`,rondaf(v.km/v.s,4)),st(`${nl(rondaf(v.km/v.s,4))} × 60 = ${v.km*60/v.s} minuten`,v.km*60/v.s)],
  fouten:v=>{ const u=v.km/v.s, h=Math.floor(u), d=Math.round((u-h)*100); return [[rondaf(u,2),'Dat is in uren. Keer 60 voor minuten.'],[h*60+d,'Je las '+nl(rondaf(u,2))+' uur als '+h+' uur en '+d+' minuten. Een uur heeft 60 minuten, niet 100.'],[rondaf(v.s/v.km*60,1),'Je deelde andersom: tijd = afstand : snelheid.']] },
  anders:v=>`Hoeveel km doe je in 1 minuut? ${v.s} : 60 = ${nl(rondaf(v.s/60,3))} km. Hoeveel minuten heb je dan nodig voor ${v.km} km?`
});

// ================= NIVEAU 8 (2F) =================
L({id:'V08.bouwtekening',niv:8,dom:'V',sub:'schaal',naam:'Bouwtekening op schaal',rm:true,verwar:['V3.schaal'],
  uitleg:'Schaal 1 : 50 betekent: alles is in het echt 50 keer zo groot. 1 cm op de tekening is 50 cm in het echt. Reken daarna om naar meters: : 100.',
  gen(r){ let s,t; do{ s=r.pick([20,25,50,100,200]); t=r.pick([2.5,3,4,4.5,6,7.5,8,9,12]) }while(Math.abs(t*s/100*100-Math.round(t*s))>1e-9); return {s,t,naar:r.ja(.7),d:r.pick(['de muur van de woonkamer','de tuin','het balkon','de garage'])} },
  vraag:v=>v.naar?`Op een bouwtekening met schaal 1 : ${v.s} is ${v.d} ${nl(v.t)} cm lang. Hoe lang is dat in het echt, in meter?`:`${v.d[0].toUpperCase()+v.d.slice(1)} is in het echt ${nl(rondaf(v.t*v.s/100,4))} m lang. Hoeveel cm is dat op een tekening met schaal 1 : ${v.s}?`,
  antw:v=>v.naar?rondaf(v.t*v.s/100,4):v.t, eenheid:v=>v.naar?'m':'cm',
  stappen:v=>v.naar?[st(`${nl(v.t)} × ${v.s} = ${nl(rondaf(v.t*v.s,4))} cm`,rondaf(v.t*v.s,4)),st(`${nl(rondaf(v.t*v.s,4))} cm = ${nl(rondaf(v.t*v.s/100,4))} m`,rondaf(v.t*v.s/100,4))]:[st(`${nl(rondaf(v.t*v.s/100,4))} m = ${nl(rondaf(v.t*v.s,4))} cm`,rondaf(v.t*v.s,4)),st(`${nl(rondaf(v.t*v.s,4))} : ${v.s} = ${nl(v.t)} cm`,v.t)],
  fouten:v=>v.naar?[[rondaf(v.t*v.s,4),'Dat is in centimeters. Deel nog door 100 voor meters.'],[rondaf(v.t*v.s/1000,4),'1 m is 100 cm, niet 1000.'],[rondaf(v.t/v.s,4),'Je deelde. In het echt is alles groter.']]:[[rondaf(v.t/100,4),'Je vergat eerst om te rekenen naar cm.'],[rondaf(v.t*v.s*v.s/100,4),'Je vermenigvuldigde. Op de tekening is alles kleiner.'],[rondaf(v.t*10,4),'Reken de meters eerst om naar centimeters: × 100.']],
  anders:v=>`Maak een tabel: 1 cm tekening → ${v.s} cm echt. Reken daarna cm om naar m.`,
  sab:v=>({intro:`Schaal 1 : ${v.s}. Op de tekening is ${v.d} ${nl(v.t)} cm. Liam rekent de echte lengte uit.`,stappen:[`${nl(v.t)} × ${v.s} = ${nl(rondaf(v.t*v.s,4))} cm.`,`Van cm naar m deel ik door 1000: ${nl(rondaf(v.t*v.s/1000,4))} m.`,`In het echt is het ${nl(rondaf(v.t*v.s/1000,4))} m.`],fout:1,juist:rondaf(v.t*v.s/100,4),check:rondaf(v.t*v.s/1000,4),eenheid:'m',vraag:'Hoe lang is het echt?',uitleg:'1 meter is 100 centimeter. Van cm naar m deel je door 100.',goed:[`${nl(rondaf(v.t*v.s,4))} : 100 = ${nl(rondaf(v.t*v.s/100,4))} m`]})
});
L({id:'G08.deelvaneen',niv:8,dom:'G',sub:'breuken',naam:'Een deel van een deel',
  uitleg:'Een deel van een deel is vermenigvuldigen: 2/3 van 3/4 = 2/3 × 3/4 = 6/12 = 1/2. Teller keer teller, noemer keer noemer, dan vereenvoudigen.',
  gen(r){ const [a,b,c,d]=r.pick([[3,4,2,3],[2,5,1,2],[3,5,2,3],[1,2,3,4],[4,5,1,4],[2,3,3,5],[5,6,2,5],[3,8,2,3]]); return {a,b,c,d,w:r.pick([['van de leerlingen komt op de fiets','daarvan fietst meer dan 5 km'],['van de bezoekers is volwassen','daarvan heeft een jaarkaart'],['van de spelers is verdediger','daarvan is links'] ])} },
  vraag:v=>`${breuk(v.a,v.b)} ${v.w[0]}. ${breuk(v.c,v.d)} ${v.w[1]}. Welk deel van het totaal is dat?`,
  opties:v=>{ const g=ggd(v.a*v.c,v.b*v.d), goed=`${v.a*v.c/g}/${v.b*v.d/g}`; const s=v.a*v.d+v.c*v.b, n=v.b*v.d, g2=ggd(s,n); return uniekOpties(goed,[[`${v.a+v.c}/${v.b+v.d}`,'Je telde tellers en noemers op. Een deel van een deel is keer.'],[`${s/g2}/${n/g2}`,'Je telde de breuken op. Het is een deel ván het eerste deel: vermenigvuldig.'],[`${v.c}/${v.d}`,'Dat deel gaat over een groep, niet over het totaal.'],[`${v.a*v.c}/${v.b+v.d}`,'De noemers moet je ook vermenigvuldigen.']]) },
  anders:v=>`Neem een voorbeeld van ${v.b*v.d*2} personen. ${breuk(v.a,v.b)} daarvan is ${v.b*v.d*2*v.a/v.b}. Daarvan ${breuk(v.c,v.d)} is ${v.b*v.d*2*v.a/v.b*v.c/v.d}. Welk deel van ${v.b*v.d*2} is dat?`
});
L({id:'M08.dikte',niv:8,dom:'M',sub:'eenheden',naam:'Heel klein en heel veel: millimeters',rm:true,
  uitleg:'Bij kleine maten reken je met millimeters. 10 mm = 1 cm, 1000 mm = 1 m. Eerst vermenigvuldigen, dan omrekenen.',
  gen(r){ const [w,d,n]=r.pick([['een vel papier',0.1,[500,1000,2500]],['een speelkaart',0.3,[52,104,300]],['een munt van 1 euro',2.3,[10,20,50]],['een plaat triplex',4,[25,50,120]]]); const nn=r.pick(n); return {w,d,n:nn,naar:Math.abs(d*nn/10-Math.round(d*nn/10))<1e-9&&r.ja()?'m':'cm'} },
  vraag:v=>`${v.w[0].toUpperCase()+v.w.slice(1)} is ${nl(v.d)} mm dik. Hoe hoog is een stapel van ${v.n}, in ${v.naar}?`,
  antw:v=>rondaf(v.d*v.n/(v.naar==='cm'?10:1000),4), eenheid:v=>v.naar,
  stappen:v=>[st(`${v.n} × ${nl(v.d)} = ${nl(rondaf(v.d*v.n,4))} mm`,rondaf(v.d*v.n,4)),st(`${nl(rondaf(v.d*v.n,4))} mm = ${nl(rondaf(v.d*v.n/(v.naar==='cm'?10:1000),4))} ${v.naar}`,rondaf(v.d*v.n/(v.naar==='cm'?10:1000),4))],
  fouten:v=>[[rondaf(v.d*v.n,4),'Dat is in millimeters. Reken nog om naar '+v.naar+'.'],[rondaf(v.d*v.n/(v.naar==='cm'?100:100),4),v.naar==='cm'?'1 cm is 10 mm, niet 100.':'1 m is 1000 mm, niet 100.'],[rondaf(v.d*v.n*(v.naar==='cm'?10:1000),4),'Naar een grotere eenheid wordt het getal kleiner: delen.']],
  anders:v=>`Reken eerst de hele stapel uit in mm. Bedenk dan: hoeveel mm is 1 ${v.naar}?`
});
L({id:'M08.veelhoek',niv:8,dom:'M',sub:'meetkunde',naam:'Hoeken in een regelmatige veelhoek',rm:true,
  uitleg:'Een veelhoek met n hoeken kun je verdelen in (n − 2) driehoeken. Samen zijn de hoeken dus (n − 2) × 180°. In een regelmatige veelhoek zijn alle hoeken gelijk: deel door n.',
  gen(r){ const [n,naam,w]=r.pick([[5,'vijfhoek','een tegel'],[6,'zeshoek','een honingraat-tegel'],[8,'achthoek','een stopbord'],[10,'tienhoek','een tafelblad'],[12,'twaalfhoek','een munt']]); return {n,naam,w} },
  vraag:v=>`${v.w[0].toUpperCase()+v.w.slice(1)} heeft de vorm van een regelmatige ${v.naam}. Hoe groot is één hoek binnenin?`,
  fig:v=>FIG.vorm(v.n),
  antw:v=>(v.n-2)*180/v.n, eenheid:'graden',
  stappen:v=>[st(`${v.n} − 2 = ${v.n-2} driehoeken`,v.n-2),st(`${v.n-2} × 180 = ${(v.n-2)*180}°`,(v.n-2)*180),st(`${(v.n-2)*180} : ${v.n} = ${(v.n-2)*180/v.n}°`,(v.n-2)*180/v.n)],
  fouten:v=>[[360/v.n,'Dat is de hoek bij het middelpunt (360 : '+v.n+'). De hoek binnenin, bij een hoekpunt, is groter.'],[(v.n-2)*180,'Dat zijn alle hoeken samen. Deel nog door '+v.n+'.'],[rondaf(180/v.n,2),'Een veelhoek is niet één driehoek. Gebruik (n − 2) × 180.']],
  anders:v=>`Trek vanuit één hoekpunt lijnen naar de andere hoekpunten. Tel de driehoeken: elke driehoek is 180°.`
});

// ================= NIVEAU 9 =================
L({id:'G09.kommadelen',niv:9,dom:'G',sub:'komma',naam:'Delen door een kommagetal',
  uitleg:'Delen door een kommagetal? Vermenigvuldig allebei de getallen met 10 of 100 tot de deler heel is. 4,5 : 0,15 = 450 : 15 = 30.',
  gen(r){ const [d,w,e]=r.pick([[0.15,'flesjes van 0,15 liter','liter'],[0.25,'bekers van 0,25 liter','liter'],[0.2,'stukken van 0,2 meter','meter'],[0.12,'zakjes van 0,12 kg','kg'],[0.4,'porties van 0,4 kg','kg']]); let q; do{ q=r.int(6,60) }while(q%10===0); return {d,w,e,q,t:rondaf(d*q,4)} },
  vraag:v=>`Je hebt ${nl(v.t)} ${v.e}. Hoeveel ${v.w} kun je ervan maken?`,
  antw:v=>v.q,
  stappen:v=>{ const ff=Number.isInteger(rondaf(v.d*10,6))?10:100; return [st(`Beide × ${ff}: ${nl(rondaf(v.t*ff,4))} : ${nl(rondaf(v.d*ff,4))}`),st(`= ${v.q}`,v.q)] },
  fouten:v=>[[rondaf(v.q/10,4),'De komma staat verkeerd. Schat: hoe vaak past '+nl(v.d)+' in 1? Ongeveer '+Math.round(1/v.d)+' keer.'],[rondaf(v.q*10,4),'De komma staat verkeerd. Vermenigvuldig beide getallen met hetzelfde.'],[rondaf(v.t*v.d,4),'Je vermenigvuldigde. Hoe vaak past '+nl(v.d)+' erin? Dat is delen.']],
  anders:v=>`Schat eerst: in 1 ${v.e} past ${nl(v.d)} ongeveer ${Math.round(1/v.d)} keer. In ${nl(v.t)} ${v.e} dus ongeveer ${Math.round(v.t/v.d)} keer.`
});
L({id:'M09.trapezium',niv:9,dom:'M',sub:'oppervlak',naam:'Oppervlakte van een trapezium',rm:true,
  uitleg:'Een trapezium heeft twee evenwijdige zijden. Oppervlakte = (a + b) : 2 × hoogte: je neemt het gemiddelde van de twee evenwijdige zijden en doet dat keer de hoogte.',
  gen(r){ let a,b; do{ a=r.int(4,14); b=r.int(2,10) }while(a<=b||(a+b)%2); return {a,b,h:r.int(3,9),d:r.pick(['een tuin','een dakvlak','een stuk weiland','een bloembed'])} },
  vraag:v=>`${v.d[0].toUpperCase()+v.d.slice(1)} heeft de vorm van een trapezium. De evenwijdige zijden zijn ${v.a} m en ${v.b} m, de hoogte is ${v.h} m. Hoeveel m² is het?`,
  fig:v=>{ const B=300, T=Math.round(B*v.b/v.a), H=150, x0=30, y0=20+H, xt=x0+(B-T)/2; return FIG.wrap(`<polygon points="${x0},${y0} ${x0+B},${y0} ${xt+T},${y0-H} ${xt},${y0-H}" class="vlak a" stroke="var(--ink)" stroke-width="2"/><line x1="${xt}" y1="${y0-H}" x2="${xt}" y2="${y0}" stroke="var(--ink)" stroke-dasharray="5 4"/>`+FIG.t(x0+B/2,y0+24,v.a+' m',{fs:16})+FIG.t(x0+B/2,y0-H-8,v.b+' m',{fs:16})+FIG.t(xt+8,y0-H/2,v.h+' m',{a:'start',fs:16}),B+60,H+56,'style="max-width:380px"') },
  antw:v=>(v.a+v.b)/2*v.h, eenheid:m2,
  stappen:v=>[st(`(${v.a} + ${v.b}) : 2 = ${(v.a+v.b)/2}`,(v.a+v.b)/2),st(`${(v.a+v.b)/2} × ${v.h} = ${(v.a+v.b)/2*v.h} m²`,(v.a+v.b)/2*v.h)],
  fouten:v=>[[(v.a+v.b)*v.h,'Je vergat te delen door 2. Je neemt het gemiddelde van de twee zijden.'],[v.a*v.h,'Je gebruikte alleen de lange zijde. Dan reken je een rechthoek die te groot is.'],[v.a*v.b*v.h/2,'Je vermenigvuldigde de zijden. Tel ze op en deel door 2.']],
  anders:v=>`Knip het trapezium in een rechthoek van ${v.b} bij ${v.h} en twee driehoekjes. Of: leg er een omgekeerde kopie naast, dan krijg je een parallellogram van ${v.a+v.b} bij ${v.h}. Neem de helft.`
});

// ================= NIVEAU 10 =================
L({id:'M10.tempo',niv:10,dom:'M',sub:'tijd',naam:'Hardlooptempo: minuten en seconden per km',rm:true,verwar:['M5.gemsnelheid'],
  uitleg:'Tempo = tijd : afstand. Reken de tijd eerst om naar seconden. 52 min 30 s = 3150 s. Op 10 km is dat 315 s per km = 5 min 15 s.',
  gen(r){ let km,t; do{ km=r.pick([5,8,10,15,21]); t=km*r.int(250,400) }while(t%60===0); return {km,t,m:Math.floor(t/60),s:t%60} },
  vraag:v=>`Je loopt ${v.km} km in ${v.m} minuten en ${v.s} seconden. Wat is je gemiddelde tempo, in seconden per km?`,
  antw:v=>v.t/v.km, eenheid:'seconden',
  stappen:v=>[st(`${v.m} × 60 + ${v.s} = ${v.t} s`,v.t),st(`${v.t} : ${v.km} = ${v.t/v.km} s per km`,v.t/v.km)],
  fouten:v=>[[rondaf((v.m+v.s/100)/v.km*100,1),'Je las '+v.m+' min '+v.s+' s als '+nl(v.m+v.s/100)+' minuten. Een minuut heeft 60 seconden, niet 100.'],[rondaf(v.m*60/v.km,1),'Je vergat de '+v.s+' seconden.'],[rondaf(v.t/v.km/60,2),'Dat is in minuten. De vraag is in seconden.']],
  anders:v=>`Zet alles in seconden: ${v.m} minuten = ${v.m*60} seconden. Tel de ${v.s} seconden erbij en verdeel over ${v.km} km.`
});

// ================= NIVEAU 11 =================
L({id:'B11.schijven',niv:11,dom:'B',sub:'tabellen',naam:'Belasting in schijven uit een tabel',rm:true,
  uitleg:'Bij schijven betaal je over elk deel van je inkomen het percentage van die schijf. Over het deel tot de grens het lage percentage, alleen over het deel daarboven het hoge.',
  gen(r){ const g=r.pick([38000,40000,42000]); const p1=r.pick([36,37]),p2=r.pick([49,50]); const ink=g+r.int(2,30)*1000; return {g,p1,p2,ink} },
  vraag:v=>`${bron('📄 Belastingtabel (vereenvoudigd)',bronTabel(['Inkomen','Tarief'],[[`tot € ${nl(v.g,0)}`,v.p1+'%'],[`boven € ${nl(v.g,0)}`,v.p2+'%']]),'per jaar')}Iemand verdient € ${nl(v.ink,0)} per jaar. Hoeveel belasting betaalt deze persoon in totaal?`,
  antw:v=>rondaf(v.g*v.p1/100+(v.ink-v.g)*v.p2/100,2), eenheid:'€',
  stappen:v=>[st(`${v.p1}% van ${nl(v.g,0)} = ${nl(v.g*v.p1/100)}`,v.g*v.p1/100),st(`${v.p2}% van ${nl(v.ink-v.g,0)} = ${nl(rondaf((v.ink-v.g)*v.p2/100,2))}`,rondaf((v.ink-v.g)*v.p2/100,2)),st(`Samen ${eur(v.g*v.p1/100+(v.ink-v.g)*v.p2/100)}`,rondaf(v.g*v.p1/100+(v.ink-v.g)*v.p2/100,2))],
  fouten:v=>[[rondaf(v.ink*v.p2/100,2),'Je rekende het hoge tarief over het hele inkomen. Dat geldt alleen voor het deel boven de grens.'],[rondaf(v.ink*v.p1/100,2),'Je vergat het hogere tarief boven de grens.'],[rondaf(v.ink*v.p1/100+(v.ink-v.g)*v.p2/100,2),'Je telde het deel boven de grens twee keer.']],
  anders:v=>`Splits het inkomen: € ${nl(v.g,0)} in de eerste schijf, € ${nl(v.ink-v.g,0)} in de tweede. Reken voor elk deel apart.`
});

// ================= NIVEAU 12 =================
L({id:'V12.nettoverandering',niv:12,dom:'V',sub:'pverandering',naam:'Eerst omhoog, dan omlaag: netto verandering',rm:true,verwar:['V5.tweekortingen'],
  uitleg:'Procentuele veranderingen na elkaar vermenigvuldig je: +25% en daarna −20% is 1,25 × 0,80 = 1,00. Netto 0%, ook al lijkt het alsof er 5% bij komt.',
  gen(r){ const [a,b]=r.pick([[25,-20],[50,-30],[20,-25],[10,-10],[40,-25],[60,-50],[-20,30],[-10,20],[30,-20]]); return {a,b,c:r.pick(['De prijs van een aandeel','Het aantal abonnees van een kanaal','De huur van een kantoor','De prijs van een vliegticket'])} },
  vraag:v=>`${v.c} ${v.a>0?'stijgt':'daalt'} eerst met ${Math.abs(v.a)}% en ${v.b>0?'stijgt':'daalt'} daarna met ${Math.abs(v.b)}%. Wat is de totale procentuele verandering? (Een daling geef je met een minteken.)`,
  negatief:true,
  antw:v=>rondaf(((1+v.a/100)*(1+v.b/100)-1)*100,2), eenheid:'%',
  stappen:v=>[st(`Factoren: ${nl(1+v.a/100)} × ${nl(1+v.b/100)} = ${nl(rondaf((1+v.a/100)*(1+v.b/100),4))}`,rondaf((1+v.a/100)*(1+v.b/100),4)),st(`${nl(rondaf((1+v.a/100)*(1+v.b/100),4))} − 1 = ${nl(rondaf(((1+v.a/100)*(1+v.b/100)-1)*100,2))}%`,rondaf(((1+v.a/100)*(1+v.b/100)-1)*100,2))],
  fouten:v=>[[v.a+v.b,'Je telde de percentages op. De tweede verandering gaat over een ander bedrag.'],[rondaf((1+v.a/100)*(1+v.b/100)*100,2),'Dat is het nieuwe niveau in procenten. Trek er 100 vanaf.'],[rondaf(-((1+v.a/100)*(1+v.b/100)-1)*100,2)||rondaf(v.a*v.b/100,2),'Let op het teken: is het eindbedrag hoger of lager dan het begin?']],
  anders:v=>`Reken met een voorbeeld van 100. Na de eerste verandering: ${nl(100+v.a)}. Daarna ${v.b>0?'+':'−'}${Math.abs(v.b)}% daarvan.`,
  sab:v=>({intro:`${v.c} verandert met ${v.a>0?'+':'−'}${Math.abs(v.a)}% en daarna met ${v.b>0?'+':'−'}${Math.abs(v.b)}%. Fenna rekent de totale verandering uit.`,stappen:[`De veranderingen zijn ${v.a>0?'+':'−'}${Math.abs(v.a)}% en ${v.b>0?'+':'−'}${Math.abs(v.b)}%.`,`Samen: ${v.a} + ${v.b<0?'('+String(v.b).replace('-','−')+')':v.b} = ${String(v.a+v.b).replace('-','−')}%.`,`Totaal ${String(v.a+v.b).replace('-','−')}%.`].map(x=>x.replace(/(^|[\s(])-(\d)/g,'$1−$2')),fout:1,juist:rondaf(((1+v.a/100)*(1+v.b/100)-1)*100,2),check:v.a+v.b,eenheid:'%',vraag:'Wat is de totale verandering echt?',uitleg:'Fenna telde de percentages op. Na de eerste verandering is het grondbedrag anders: vermenigvuldig de groeifactoren.',goed:[`${nl(1+v.a/100)} × ${nl(1+v.b/100)} = ${nl(rondaf((1+v.a/100)*(1+v.b/100),4))}`]})
});
L({id:'B12.gemverandering',niv:12,dom:'B',sub:'grafieken',naam:'Gemiddelde verandering uit een grafiek',rm:true,verwar:['B7.gemtoename'],
  uitleg:'Gemiddelde verandering op een interval = (eindwaarde − beginwaarde) : (eindtijd − begintijd). Lees beide punten precies af, let op de eenheden op de assen.',
  gen(r){ const k=r.pick([2,3,4,5]); let y; do{ y=[r.int(2,6)*10]; for(let i=1;i<=6;i++) y.push(y[i-1]+r.int(-1,4)*10) }while(Math.max(...y)>200||Math.min(...y)<10); let i,j; do{ i=r.int(0,3); j=r.int(i+2,6) }while(y[j]===y[i]); return {k,y,i,j,c:r.pick([['Hoogte van een zonnebloem','dag','cm'],['Aantal downloads van een app','week','× 1000'],['Waterstand in een stuwmeer','uur','cm']])} },
  vraag:v=>`De grafiek toont: ${v.c[0].toLowerCase()} (${v.c[2]}). Bereken de gemiddelde verandering per ${v.c[1]} tussen ${v.c[1]} ${v.i*v.k} en ${v.c[1]} ${v.j*v.k}. Rond af op 2 decimalen.`,
  fig:v=>FIG.grafiek([{punten:v.y.map((y,t)=>[t*v.k,y])}],{xmin:0,xmax:6*v.k,xs:v.k,ymin:0,ymax:Math.ceil((Math.max(...v.y)+10)/20)*20,ys:Math.max(...v.y)>90?20:10,xl:v.c[1],yl:v.c[2]}),
  negatief:true,
  antw:v=>rondaf((v.y[v.j]-v.y[v.i])/((v.j-v.i)*v.k),2),
  stappen:v=>[st(`Verandering: ${v.y[v.j]} − ${v.y[v.i]} = ${v.y[v.j]-v.y[v.i]}`,v.y[v.j]-v.y[v.i]),st(`Tijd: ${v.j*v.k} − ${v.i*v.k} = ${(v.j-v.i)*v.k}`,(v.j-v.i)*v.k),st(`${v.y[v.j]-v.y[v.i]} : ${(v.j-v.i)*v.k} = ${nl(rondaf((v.y[v.j]-v.y[v.i])/((v.j-v.i)*v.k),2))}`,rondaf((v.y[v.j]-v.y[v.i])/((v.j-v.i)*v.k),2))],
  fouten:v=>[[v.y[v.j]-v.y[v.i],'Dat is de totale verandering. Deel nog door de tijd ertussen.'],[rondaf((v.y[v.j]-v.y[v.i])/(v.j-v.i),2),'Je deelde door het aantal hokjes. Elk hokje op de tijdas is '+v.k+' '+v.c[1]+'.'],[rondaf((v.j-v.i)*v.k/(v.y[v.j]-v.y[v.i]),2),'Je deelde andersom. Het is verandering : tijd.']],
  anders:v=>`Zet twee stippen op de grafiek: bij ${v.i*v.k} en bij ${v.j*v.k}. Hoeveel ben je omhoog of omlaag gegaan, en over hoeveel ${v.c[1]}?`
});
L({id:'M12.mantel',niv:12,dom:'M',sub:'oppervlak',naam:'Oppervlakte van een cilinder: hoeveel materiaal?',rm:true,
  uitleg:'Rol de zijkant (mantel) van een cilinder uit: dat is een rechthoek. De breedte is de omtrek van de cirkel (π × diameter), de hoogte is de hoogte van de cilinder. Boven- en onderkant zijn cirkels: π × r².',
  gen(r){ return {d:r.pick([6,7,8,10,12]),h:r.pick([10,11,12,15,20]),t:r.pick(['mantel','totaal']),w:r.pick([['Een blik tomaten','cm'],['Een koker voor posters','cm'],['Een kaars','cm'],['Een regenton','dm']])} },
  vraag:v=>v.t==='mantel'?`${v.w[0]} is een cilinder met een diameter van ${v.d} ${v.w[1]} en een hoogte van ${v.h} ${v.w[1]}. Hoeveel ${v.w[1]}² materiaal is er nodig voor de zijkant (de mantel)? Rond af op 1 decimaal.`:`${v.w[0]} is een gesloten cilinder met een diameter van ${v.d} ${v.w[1]} en een hoogte van ${v.h} ${v.w[1]}. Wat is de totale oppervlakte, in ${v.w[1]}²? Rond af op 1 decimaal.`,
  antw:v=>v.t==='mantel'?rondaf(Math.PI*v.d*v.h,1):rondaf(Math.PI*v.d*v.h+2*Math.PI*(v.d/2)**2,1), eenheid:v=>v.w[1]+'²',
  stappen:v=>{ const m=rondaf(Math.PI*v.d*v.h,4), c=rondaf(Math.PI*(v.d/2)**2,4); return v.t==='mantel'?[st(`Omtrek: π × ${v.d} ≈ ${nl(rondaf(Math.PI*v.d,2))}`,rondaf(Math.PI*v.d,2)),st(`Mantel: ${nl(rondaf(Math.PI*v.d,2))} × ${v.h} ≈ ${nl(rondaf(m,1))}`,rondaf(m,1))]:[st(`Mantel: π × ${v.d} × ${v.h} ≈ ${nl(rondaf(m,1))}`,rondaf(m,1)),st(`Twee cirkels: 2 × π × ${nl(v.d/2)}² ≈ ${nl(rondaf(2*c,1))}`,rondaf(2*c,1)),st(`Samen ≈ ${nl(rondaf(m+2*c,1))}`,rondaf(m+2*c,1))] },
  fouten:v=>{ const m=Math.PI*v.d*v.h, c=Math.PI*(v.d/2)**2; return v.t==='mantel'?[[rondaf(Math.PI*(v.d/2)*v.h,1),'Je gebruikte de straal. De omtrek is π × diameter (of 2 × π × straal).'],[rondaf(c*v.h,1),'Dat is de inhoud. De vraag is de oppervlakte van de zijkant.'],[rondaf(v.d*v.h,1),'Je vergat π. De breedte van het etiket is de omtrek van de cirkel.']]:[[rondaf(m,1),'Dat is alleen de mantel. Tel boven- en onderkant erbij.'],[rondaf(m+c,1),'Een gesloten cilinder heeft twee cirkels: boven en onder.'],[rondaf(m+2*Math.PI*v.d**2,1),'Je gebruikte de diameter in π × r². Neem de straal: '+nl(v.d/2)+'.']] },
  anders:v=>`Pak een blik en haal het etiket eraf: het is een rechthoek. Hoe breed is die rechthoek? Precies één keer rond het blik.`
});

// ================= extra toetsopgave niveau 5 =================
L({id:'X5.folder',niv:5,dom:'V',sub:'vtabel',naam:'Toetsopgave: aanbieding uit een folder',ctx:true,
  uitleg:'Lees in een folder eerst wat de actie precies is. Bij "3 halen, 2 betalen" betaal je voor elke 3 stuks er maar 2. Niet alle informatie in de folder heb je nodig.',
  gen(r){ const [d,p]=r.pick([['pak sap',1.29],['zak chips',1.49],['pot pindakaas',2.19],['fles limonade',1.79],['reep chocola',0.99]]); const n=r.pick([4,5,6,7,8,9]); return {d,p,n,g:r.pick(['Zuivelweek: yoghurt 2e halve prijs','Brood van de dag: € 1,95','Elke zaterdag gratis koffie'])} },
  vraag:v=>`${bron('🛒 Weekfolder',`<p><b>${v.d[0].toUpperCase()+v.d.slice(1)}: ${eur(v.p)} per stuk</b></p><p>Actie: 3 halen, 2 betalen</p><p class="bronvoet">${v.g} · Geldig t/m zondag · Op = op</p>`)}Je koopt ${v.n} keer een ${v.d}. Hoeveel betaal je?`,
  antw:v=>rondaf((v.n-Math.floor(v.n/3))*v.p,2), eenheid:'€',
  stappen:v=>[st(`${v.n} stuks: ${Math.floor(v.n/3)} keer 3 stuks, dus ${Math.floor(v.n/3)} gratis`,Math.floor(v.n/3)),st(`Je betaalt ${v.n-Math.floor(v.n/3)} stuks`,v.n-Math.floor(v.n/3)),st(`${v.n-Math.floor(v.n/3)} × ${eur(v.p)} = ${eur((v.n-Math.floor(v.n/3))*v.p)}`,rondaf((v.n-Math.floor(v.n/3))*v.p,2))],
  fouten:v=>[[rondaf(v.n*v.p,2),'Je vergat de actie: van elke 3 stuks is er één gratis.'],[rondaf(v.n*2/3*v.p,2),'Je nam twee derde van alles. Maar alleen volle groepjes van 3 geven een gratis stuk.'],[rondaf((v.n-1)*v.p,2),'Er is niet maar één gratis: tel hoeveel keer 3 er in '+v.n+' past.']],
  anders:v=>`Zet de ${v.n} stuks in groepjes van 3. In elk vol groepje is er één gratis. Wat je over hebt, betaal je gewoon.`
});

// ================= kale opgaven niveau 5–6 (doorstroomtoets: 20–35% van de opgaven is kaal) =================
L({id:'G05.keersom',niv:5,dom:'G',sub:'bewerkingen',naam:'Kaal rekenen: vermenigvuldigen',kaal:true,
  uitleg:'Splits het tweede getal: 47 × 23 = 47 × 20 + 47 × 3 = 940 + 141 = 1081. Schat vooraf: ongeveer 50 × 20 = 1000.',
  gen(r){ let a,b; do{ a=r.int(13,89); b=r.int(12,49) }while(a%10===0||b%10===0); return {a,b} },
  vraag:v=>`Reken uit: ${v.a} × ${v.b}`,
  antw:v=>v.a*v.b,
  stappen:v=>{ const t=Math.floor(v.b/10)*10, e=v.b%10; return [st(`${v.a} × ${t} = ${v.a*t}`,v.a*t),st(`${v.a} × ${e} = ${v.a*e}`,v.a*e),st(`${v.a*t} + ${v.a*e} = ${v.a*v.b}`,v.a*v.b)] },
  fouten:v=>{ const t=Math.floor(v.b/10), e=v.b%10; return [[v.a*t+v.a*e,'Je deed '+v.a+' × '+t+' in plaats van '+v.a+' × '+t*10+'.'],[v.a*t*10,'Je vergat '+v.a+' × '+e+'.'],[Math.floor(v.a/10)*t*100+(v.a%10)*e,'Je vermenigvuldigde alleen tientallen met tientallen en eenheden met eenheden. Elk deel moet met elk deel.']] },
  anders:v=>`Schat eerst: ongeveer ${Math.round(v.a/10)*10} × ${Math.round(v.b/10)*10} = ${Math.round(v.a/10)*10*Math.round(v.b/10)*10}. Je antwoord moet daar in de buurt liggen.`
});
L({id:'M05.omrekenen',niv:5,dom:'M',sub:'eenheden',naam:'Kaal rekenen: maten omrekenen',kaal:true,
  uitleg:'Gebruik het metriek stelsel: km → m is × 1000, m → cm is × 100, kg → g is × 1000, l → ml is × 1000. Naar een kleinere maat wordt het getal groter.',
  gen(r){ const [a,b,f]=r.pick([['km','m',1000],['m','cm',100],['kg','g',1000],['l','ml',1000],['m','mm',1000],['cm','mm',10]]); const naar=r.ja(); const x=r.pick([0.25,0.4,1.5,2.75,3.2,0.08,12.5]); return {a,b,f,naar,x} },
  vraag:v=>v.naar?`${nl(v.x)} ${v.a} = … ${v.b}`:`${nl(rondaf(v.x*v.f,4))} ${v.b} = … ${v.a}`,
  antw:v=>v.naar?rondaf(v.x*v.f,4):v.x, eenheid:v=>v.naar?v.b:v.a,
  stappen:v=>v.naar?[st(`1 ${v.a} = ${v.f} ${v.b}`,v.f),st(`${nl(v.x)} × ${v.f} = ${nl(rondaf(v.x*v.f,4))}`,rondaf(v.x*v.f,4))]:[st(`1 ${v.a} = ${v.f} ${v.b}`,v.f),st(`${nl(rondaf(v.x*v.f,4))} : ${v.f} = ${nl(v.x)}`,v.x)],
  fouten:v=>v.naar?[[rondaf(v.x/v.f,6),'Naar een kleinere maat wordt het getal groter: keer '+v.f+'.'],[rondaf(v.x*v.f/10,4),'Eén nul te weinig: 1 '+v.a+' = '+v.f+' '+v.b+'.'],[rondaf(v.x*v.f*10,4),'Eén nul te veel: 1 '+v.a+' = '+v.f+' '+v.b+'.']]:[[rondaf(v.x*v.f*v.f,4),'Naar een grotere maat wordt het getal kleiner: delen door '+v.f+'.'],[rondaf(v.x*10,4),'Eén nul te weinig weggestreept: 1 '+v.a+' = '+v.f+' '+v.b+'.'],[rondaf(v.x/10,6),'Eén nul te veel weggestreept.']],
  anders:v=>`Denk aan iets bekends: 1 ${v.a} is ${v.f} ${v.b}. Wordt het getal groter of kleiner?`
});
L({id:'G06.kommaminus',niv:6,dom:'G',sub:'komma',naam:'Kaal rekenen: kommagetallen aftrekken',kaal:true,
  uitleg:'Zet de komma’s onder elkaar en maak de getallen even lang: 12,5 − 3,75 = 12,50 − 3,75 = 8,75.',
  gen(r){ let a,b; do{ a=r.int(30,250)/10; b=r.int(105,995)/100 }while(b>=a||Math.round(b*100)%10===0); return {a,b} },
  vraag:v=>`Reken uit: ${nl(v.a)} − ${nl(v.b)}`,
  antw:v=>rondaf(v.a-v.b,2),
  stappen:v=>[st(`${nl(v.a)} = ${v.a.toFixed(2).replace('.',',')}`),st(`${v.a.toFixed(2).replace('.',',')} − ${nl(v.b)} = ${nl(rondaf(v.a-v.b,2))}`,rondaf(v.a-v.b,2))],
  fouten:v=>{ const ac=Math.round(v.a*10), bc=Math.round(v.b*100); return [[rondaf(Math.floor(v.a)-Math.floor(v.b)+Math.abs((ac%10)*10-bc%100)/100,2),'Je trok achter de komma klein van groot af. Maak de getallen even lang en leen waar nodig.'],[rondaf(v.a-v.b/10,3),'De komma’s stonden niet onder elkaar.'],[rondaf(v.a-v.b+1,2),'Je leende, maar vergat de 1 bij de hele getallen eraf te halen.']] },
  anders:v=>`Denk aan geld: ${eur(v.a)} − ${eur(v.b)}. Tel op vanaf ${eur(v.b)}.`
});
L({id:'V06.procentvan',niv:6,dom:'V',sub:'procent',naam:'Kaal rekenen: procent van een getal',kaal:true,verwar:['V2.procent'],
  uitleg:'Reken via 10% of 1%: 15% van 240 = 10% (24) + 5% (12) = 36.',
  gen(r){ return {p:r.pick([5,15,20,25,30,35,40,60,75]),g:r.pick([40,60,80,120,180,240,360,480,600])} },
  vraag:v=>`Hoeveel is ${v.p}% van ${v.g}?`,
  antw:v=>rondaf(v.p*v.g/100,2),
  stappen:v=>[st(`10% van ${v.g} = ${nl(v.g/10)}`,v.g/10),st(`${v.p}% = ${nl(v.p/10)} × ${nl(v.g/10)} = ${nl(rondaf(v.p*v.g/100,2))}`,rondaf(v.p*v.g/100,2))],
  fouten:v=>[[rondaf(v.g-v.p*v.g/100,2),'Dat is wat er overblijft. De vraag is '+v.p+'% ván '+v.g+'.'],[rondaf(v.g/v.p,2),'Je deelde door '+v.p+'. Procent is per honderd: deel door 100 en doe keer '+v.p+'.'],[rondaf(v.p*v.g/10,2),'Eén nul te weinig weggestreept: 1% van '+v.g+' is '+nl(v.g/100)+'.']],
  anders:v=>`1% van ${v.g} is ${nl(v.g/100)}. Dan is ${v.p}% dus ${v.p} keer zoveel.`
});

// Nieuwe leerdoelen tellen voor bestaande leerlingen pas mee in de beheersing zodra ze geoefend zijn,
// zodat hun voortgangsbalken niet ineens zakken door de uitbreiding. Nieuwe accounts tellen alles mee.
LDS.slice(NIEUW_VANAF_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,10,29) });

// ===== Strategieën: handig rekenen (compenseren, splitsen, aanvullen, ankers) =====
// Bij hoofdrekenen gaat het niet alleen om het antwoord, maar om een handige aanpak kiezen. Deze leerdoelen vragen
// welke berekening hetzelfde oplevert of welke aanpak het handigst is. De foute opties zijn echte denkfouten
// (verkeerd compenseren, maar één deel vermenigvuldigen, delen door het percentage).
const NIEUW_STRATEGIE_LDS=LDS.length;

L({id:'G02.compenseren',niv:2,dom:'G',sub:'bewerkingen',naam:'Handig rekenen: compenseren',verwar:['G02.tot100'],
  uitleg:'Maak van een lastig getal een mooi tiental en verbeter daarna. 38 + 47: maak van 38 een 40. Je deed er 2 bij, dus haal je er straks 2 af: 40 + 47 − 2.',
  gen(r){ const k=r.pick([1,2]); const a=r.int(2,6)*10-k; let b; do{ b=r.int(21,49) }while(b%10===0); return {a,b,k,t:a+k} },
  vraag:v=>`Welke som geeft hetzelfde antwoord als <b>${v.a} + ${v.b}</b>?`,
  opties:v=>uniekOpties(`${v.t} + ${v.b} − ${v.k}`,[
    [`${v.t} + ${v.b} + ${v.k}`,`Je maakte ${v.a} eerst ${v.k} groter. Dan moet je er straks ${v.k} weer af halen, niet erbij doen.`],
    [`${v.t} + ${v.b} − ${10-v.k}`,`Je haalde ${10-v.k} eraf. Maar je had ${v.a} maar ${v.k} groter gemaakt.`],
    [`${v.t} + ${v.b+v.k}`,`Je deed bij allebei de getallen ${v.k} erbij. Dan wordt het antwoord ${2*v.k} te groot.`]]),
  anders:v=>`Denk aan geld: ${v.a} euro is bijna ${v.t} euro. Je rekent met ${v.t} en geeft daarna ${v.k} euro terug: ${v.t} + ${v.b} = ${v.t+v.b}, en ${v.t+v.b} − ${v.k} = ${v.a+v.b}.`
});
L({id:'G03.splitskeer',niv:3,dom:'G',sub:'bewerkingen',naam:'Handig rekenen: keer met splitsen',verwar:['G03.keer'],
  uitleg:'6 × 48 is lastig. 48 is 50 − 2. Dan is 6 × 48 = 6 × 50 − 6 × 2. Let op: ook de 2 moet keer 6.',
  gen(r){ const a=r.int(3,9); const m=r.pick([1,2]); const t=r.int(3,9)*10; return {a,m,t,b:t-m} },
  vraag:v=>`Welke som geeft hetzelfde antwoord als <b>${v.a} × ${v.b}</b>?`,
  opties:v=>uniekOpties(`${v.a} × ${v.t} − ${v.a} × ${v.m}`,[
    [`${v.a} × ${v.t} − ${v.m}`,`Je haalde maar ${v.m} eraf. Je hebt ${v.a} keer ${v.m} te veel gerekend, dus er moet ${v.a} × ${v.m} af.`],
    [`${v.a} × ${v.t-10} + ${10-v.m}`,`De ${10-v.m} moet ook keer ${v.a}. Je vergat één deel te vermenigvuldigen.`],
    [`${v.a} × ${v.t} + ${v.a} × ${v.m}`,`${v.b} is kleiner dan ${v.t}. Dus moet het stukje eraf, niet erbij.`]]),
  anders:v=>`Teken ${v.a} rijen van ${v.t} stippen. Bij ${v.b} haal je uit elke rij ${v.m} stip(pen) weg: dat zijn ${v.a} × ${v.m} = ${v.a*v.m} stippen. ${v.a} × ${v.t} = ${v.a*v.t}, min ${v.a*v.m} is ${v.a*v.b}.`
});
L({id:'G03.aanvullen',niv:3,dom:'G',sub:'bewerkingen',naam:'Handig rekenen: aanvullen bij aftrekken',verwar:['G03.cijferen'],
  uitleg:'Liggen twee getallen dicht bij elkaar, zoals 502 − 497? Tel dan van het kleine getal naar het grote: van 497 naar 500 is 3, van 500 naar 502 is 2. Samen 5.',
  gen(r){ const h=r.int(3,9)*100; const k=r.int(1,6), m=r.int(1,6); return {h,k,m,a:h+k,b:h-m} },
  vraag:v=>`Wat is de handigste manier om <b>${v.a} − ${v.b}</b> uit te rekenen?`,
  opties:v=>uniekOpties(`Aanvullen: van ${v.b} naar ${v.a} tellen`,[
    [`Onder elkaar cijferen met lenen`,`Dat kan, maar met lenen over de nul gaat het vaak mis. De getallen liggen dicht bij elkaar, dus tellen van ${v.b} naar ${v.a} is veel sneller: ${v.k+v.m}.`],
    [`Rijgen: eerst ${v.h-100} eraf, dan ${100-v.m} eraf`,`Dat kan wel, maar het zijn grote stappen met veel kans op fouten. Aanvullen is hier in één keer klaar: ${v.k+v.m}.`],
    [`Optellen: ${v.a} + ${v.b}`,`Bij min mag je niet optellen. Je zoekt het verschil tussen de twee getallen.`]]),
  anders:v=>({tekst:`Op de getallenlijn: van ${v.b} naar ${v.h} is ${v.m}, van ${v.h} naar ${v.a} is ${v.k}. Het verschil is ${v.m} + ${v.k} = ${v.k+v.m}.`,svg:FIG.lijn(v.h-10,v.h+10,1,[{x:v.b,label:String(v.b)},{x:v.h,label:String(v.h)},{x:v.a,label:String(v.a)}],5)})
});
L({id:'V05.anker',niv:5,dom:'V',sub:'procent',naam:'Handig rekenen: procenten met een ankerbreuk',verwar:['V1.procent'],
  uitleg:'Sommige procenten zijn een makkelijke breuk. 50% = de helft (: 2), 25% = een kwart (: 4), 20% = een vijfde (: 5), 10% = een tiende (: 10).',
  gen(r){ const [p,d]=r.pick([[50,2],[25,4],[20,5],[10,10]]); const a=d*r.int(6,24); return {p,d,a} },
  vraag:v=>`Hoe reken je handig <b>${v.p}% van ${v.a}</b> uit?`,
  opties:v=>uniekOpties(`${v.a} : ${v.d}`,[
    [`${v.a} : ${v.p}`,`Je deelde door het percentage. ${v.p}% betekent ${v.p} van de 100, dat is 1/${v.d} deel. Dus deel je door ${v.d}.`],
    [`${v.a} − ${v.p}`,`Procent is een deel van het getal, geen getal dat je eraf haalt.`],
    [`${v.a} × ${v.d}`,`Een deel van iets is kleiner dan het geheel. Je moet delen, niet vermenigvuldigen.`]]),
  anders:v=>`${v.p}% = ${v.p}/100 = 1/${v.d}. Dus ${v.p}% van ${v.a} is ${v.a} : ${v.d} = ${v.a/v.d}.`
});

LDS.slice(NIEUW_STRATEGIE_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,10,29,12); l.strategie=true });

// ===== Groep 3 en 4 (niveau 1 en 2): van plaatje naar som =====
// Jonge kinderen leren rekenen in drie treden: eerst met plaatjes, dan met plaatjes én de som, daarna alleen de som.
// Leerdoelen met `beeld` krijgen die opbouw vanzelf (zie beeldStap in vraag.js). `beeldVraag` is de vraag bij trede 1:
// zonder som, alleen kijken en tellen. Vaste modellen uit groep 3 en 4: bussom, vleksom, splitshuisje, dobbelstenen,
// rekenrek, getallenlijn, tientallen en losse blokjes, honderdveld.
const NIEUW_BEELD_LDS=LDS.length;

// ---------- beelden ----------
// rij plaatjes; de laatste `weg` zijn doorgestreept (erafsom)
FIG.rij=(n,emoji,weg=0)=>{ const per=10, w=34; let o='';
  for(let i=0;i<n;i++){ const x=14+(i%per)*w+(i%per>=5?10:0), y=34+Math.floor(i/per)*38; o+=`<text x="${x}" y="${y}" font-size="26">${emoji}</text>`;
    if(i>=n-weg) o+=`<line x1="${x-2}" y1="${y-24}" x2="${x+30}" y2="${y+6}" stroke="var(--fout)" stroke-width="4" stroke-linecap="round"/>` }
  return FIG.wrap(o,Math.max(120,24+Math.min(n,per)*w+(n>5?10:0)),14+Math.ceil(n/per)*38,'style="max-width:380px"') };
// twee groepjes plaatjes met een plusteken ertussen
FIG.samen=(a,b,emoji)=>{ const blok=(n,x0)=>{ let o=`<rect x="${x0}" y="6" width="${Math.min(5,n)*30+16}" height="${18+Math.ceil(n/5)*32}" rx="10" class="vlak leeg"/>`; for(let k=0;k<n;k++) o+=`<text x="${x0+8+(k%5)*30}" y="${36+Math.floor(k/5)*32}" font-size="24">${emoji}</text>`; return o };
  const wa=Math.min(5,a)*30+16, h=24+Math.max(Math.ceil(a/5),Math.ceil(b/5))*32;
  return FIG.wrap(blok(a,8)+FIG.t(wa+26,h/2+8,'+',{fs:30})+blok(b,wa+44),wa+60+Math.min(5,b)*30+16,h,'style="max-width:440px"') };
// bus met kinderen; erbij > 0: er stappen kinderen in, erbij < 0: er stappen kinderen uit
FIG.bus=(binnen,erbij)=>{ const kid='🧒'; let o=`<rect x="170" y="20" width="300" height="96" rx="16" class="vlak b"/><rect x="440" y="34" width="22" height="46" rx="4" fill="#fff" opacity=".85"/>`+
  `<circle cx="215" cy="122" r="17" fill="var(--ink)"/><circle cx="420" cy="122" r="17" fill="var(--ink)"/>`;
  const uit=erbij<0?-erbij:0;   // wie uitstapt, staat vaag in de bus (die gaat er dus af)
  for(let i=0;i<binnen;i++) o+=`<text x="${182+(i%8)*31}" y="${62+Math.floor(i/8)*36}" font-size="24" ${i>=binnen-uit?'opacity=".3"':''}>${kid}</text>`;
  const n=Math.abs(erbij);
  if(erbij>0){ for(let k=0;k<n;k++) o+=`<text x="${8+(k%4)*34}" y="${60+Math.floor(k/4)*36}" font-size="26">${kid}</text>`; o+=`<path d="M138 70 h24 m-10 -10 l10 10 l-10 10" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round"/>` }
  else if(erbij<0){ for(let k=0;k<n;k++) o+=`<text x="${500+(k%4)*34}" y="${60+Math.floor(k/4)*36}" font-size="26">${kid}</text>`; o+=`<path d="M474 120 h22 m-10 -10 l10 10 l-10 10" fill="none" stroke="var(--acc)" stroke-width="5" stroke-linecap="round"/>` }
  return FIG.wrap(o,640,148,'style="max-width:560px"') };
// vleksom: n plaatjes zichtbaar, de rest ligt onder een vlek
FIG.vlek=(zicht,emoji)=>{ let o=''; for(let k=0;k<zicht;k++) o+=`<text x="${12+(k%5)*32+(k>=5?0:0)}" y="${40+Math.floor(k/5)*34}" font-size="26">${emoji}</text>`;
  const x=Math.min(5,Math.max(1,zicht))*32+40;
  o+=`<path d="M${x} 30 q 20 -34 60 -14 q 40 -8 46 28 q 26 30 -10 48 q -24 26 -60 4 q -44 6 -40 -30 q -18 -20 4 -36 z" fill="#5a6170"/>`+FIG.t(x+50,64,'?',{c:'op',fs:30});
  return FIG.wrap(o,x+130,Math.max(110,24+Math.ceil(zicht/5)*34),'style="max-width:380px"') };
// splitshuisje: bovenin het getal, onderin de twee delen (null = vraagteken)
FIG.huisje=(boven,l,r)=>{ const s=x=>x==null?'?':String(x);
  const o=`<polygon points="20,70 110,8 200,70" class="vlak a"/>`+FIG.t(110,58,s(boven),{c:'op',fs:26})+
    `<rect x="20" y="70" width="90" height="64" class="vlak leeg" style="fill:var(--kaart)"/><rect x="110" y="70" width="90" height="64" class="vlak leeg" style="fill:var(--kaart)"/>`+
    FIG.t(65,112,s(l),{fs:26})+FIG.t(155,112,s(r),{fs:26});
  return FIG.wrap(o,220,142,'style="max-width:200px"') };
// dobbelstenen met ogen
FIG.dobbel=(...worpen)=>{ const P={1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],6:[[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]]};
  let o=''; worpen.forEach((w,i)=>{ const x=12+i*104; o+=`<rect x="${x}" y="8" width="84" height="84" rx="14" style="fill:var(--kaart);stroke:var(--ink);stroke-width:3"/>`;
    P[w].forEach(([c,r])=>{ o+=`<circle cx="${x+18+c*24}" cy="${26+r*24}" r="8" fill="var(--ink)"/>` }) });
  return FIG.wrap(o,20+worpen.length*104,100,'style="max-width:'+(110*worpen.length)+'px"') };
// weegschaal: links en rechts een plaatje; de zware kant zakt
FIG.weegschaal=(links,rechts,zwaarLinks)=>{ const d=zwaarLinks?16:-16;
  const o=`<polygon points="160,60 145,150 175,150" fill="var(--ink)"/><line x1="40" y1="${60+d}" x2="280" y2="${60-d}" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>`+
    `<text x="${40}" y="${50+d}" text-anchor="middle" font-size="40">${links}</text><text x="${280}" y="${50-d}" text-anchor="middle" font-size="40">${rechts}</text>`;
  return FIG.wrap(o,320,160,'style="max-width:300px"') };
// honderdveld: 10 rijen van 10; het gezochte vakje is gekleurd met een vraagteken; `hint` vakjes tonen hun getal
FIG.honderdveld=(doel,hint)=>{ const s=30; let o='';
  for(let i=1;i<=100;i++){ const c=(i-1)%10, r=Math.floor((i-1)/10), x=6+c*s, y=6+r*s; const isDoel=i===doel, toon=hint.includes(i);
    o+=`<rect x="${x}" y="${y}" width="${s}" height="${s}" class="vlak ${isDoel?'a':'leeg'}" style="${isDoel?'':'fill:var(--kaart)'}"/>`;
    if(isDoel) o+=FIG.t(x+s/2,y+21,'?',{c:'op',fs:16}); else if(toon) o+=FIG.t(x+s/2,y+20,String(i),{fs:12}) }
  return FIG.wrap(o,312,312,'style="max-width:320px"') };
// digitale klok
FIG.digitaal=(u,m)=>FIG.wrap(`<rect x="6" y="6" width="188" height="78" rx="12" fill="#1f2430"/>`+`<text x="100" y="60" text-anchor="middle" font-size="40" font-family="monospace" style="fill:#7CFC9A">${String(u).padStart(2,'0')}:${String(m).padStart(2,'0')}</text>`,200,90,'style="max-width:220px"');

const DINGEN=[['appel','appels','🍎'],['peer','peren','🍐'],['bal','ballen','⚽'],['ster','sterren','⭐'],['eendje','eendjes','🐥'],['vis','vissen','🐟']];

// ================= NIVEAU 1 (groep 3) =================
L({id:'G01.erbij10',niv:1,dom:'G',sub:'bewerkingen',naam:'Erbijsommen tot 10 met plaatjes',verwar:['G01.eraf10'],
  uitleg:'Bij een erbijsom komt er iets bij. Tel eerst de eerste groep. Tel dan verder met de tweede groep.',
  gen(r){ const a=r.int(1,7), b=r.int(1,10-a); const [e,m,i]=r.pick(DINGEN); return {a,b,e,m,i,k:kind(r)} },
  beeld:v=>FIG.samen(v.a,v.b,v.i),
  beeldVraag:v=>`Hoeveel ${v.m} zijn het samen?`,
  vraag:v=>`${v.a} + ${v.b} = ?`,
  antw:v=>v.a+v.b,
  stappen:v=>[st(`Begin bij ${v.a}`,v.a),st(`Tel ${v.b} verder: ${Array.from({length:v.b},(_,i)=>v.a+i+1).join(', ')}`,v.a+v.b)],
  fouten:v=>zonderGelijk(v.a+v.b,[[Math.abs(v.a-v.b),'Er komt iets bij. Dan wordt het meer, niet minder.'],[v.a+v.b+1,'Eén te veel. Tel je de eerste opnieuw mee?'],[v.a+v.b-1,'Eén te weinig. Tel nog eens precies.']]),
  anders:v=>({tekst:`Spring op de getallenlijn. Begin bij ${v.a} en spring ${v.b} keer vooruit.`,svg:FIG.lijn(0,10,1,[{x:v.a,label:String(v.a)}],1)})
});
L({id:'G01.eraf10',niv:1,dom:'G',sub:'bewerkingen',naam:'Erafsommen tot 10 met plaatjes',verwar:['G01.erbij10'],
  uitleg:'Bij een erafsom gaat er iets af. Streep weg wat eraf gaat. Tel wat er overblijft.',
  gen(r){ const a=r.int(3,10), b=r.int(1,a-1); const [e,m,i]=r.pick(DINGEN); return {a,b,e,m,i} },
  beeld:v=>FIG.rij(v.a,v.i,v.b),
  beeldVraag:v=>`Er waren ${v.a} ${v.m}. De doorgestreepte ${v.m} zijn weg. Hoeveel ${v.m} zijn er over?`,
  vraag:v=>`${v.a} − ${v.b} = ?`,
  antw:v=>v.a-v.b,
  stappen:v=>[st(`Begin bij ${v.a}`,v.a),st(`Tel ${v.b} terug: ${Array.from({length:v.b},(_,i)=>v.a-i-1).join(', ')}`,v.a-v.b)],
  fouten:v=>zonderGelijk(v.a-v.b,[[v.a+v.b,'Er gaat iets af. Dan wordt het minder, niet meer.'],[v.b,'Dat is wat er weg is. De vraag is wat er over is.'],[v.a-v.b+1,'Eén te veel. Tel nog eens wat er over is.']]),
  anders:v=>({tekst:`Spring op de getallenlijn. Begin bij ${v.a} en spring ${v.b} keer terug.`,svg:FIG.lijn(0,10,1,[{x:v.a,label:String(v.a)}],1)})
});
L({id:'G01.bus',niv:1,dom:'G',sub:'bewerkingen',naam:'Bussommen: wie stapt er in en uit?',
  uitleg:'Kijk eerst hoeveel kinderen er al in de bus zitten. Stappen er kinderen in? Dan komen er kinderen bij. Stappen er kinderen uit? Dan gaan er kinderen af.',
  gen(r){ const in_=r.ja(.55); const a=r.int(2,8); const b=in_?r.int(1,Math.min(6,12-a)):r.int(1,a-1); return {a,b,in_} },
  beeld:v=>FIG.bus(v.a,v.in_?v.b:-v.b),
  beeldVraag:v=>v.in_?`Er stappen kinderen in de bus. Hoeveel kinderen zitten er nu in de bus?`:`Er stappen kinderen uit de bus. Hoeveel kinderen zitten er nu nog in de bus?`,
  vraag:v=>v.in_?`In de bus zitten ${v.a} kinderen. Er stappen ${v.b} ${v.b===1?'kind':'kinderen'} in. Hoeveel kinderen zitten er nu in de bus?`:`In de bus zitten ${v.a} kinderen. Er ${v.b===1?'stapt 1 kind':'stappen '+v.b+' kinderen'} uit. Hoeveel kinderen zitten er nu in de bus?`,
  antw:v=>v.in_?v.a+v.b:v.a-v.b,
  stappen:v=>[st(`In de bus: ${v.a}`,v.a),st(v.in_?`Er komen ${v.b} bij: ${v.a} + ${v.b} = ${v.a+v.b}`:`Er gaan ${v.b} af: ${v.a} − ${v.b} = ${v.a-v.b}`,v.in_?v.a+v.b:v.a-v.b)],
  fouten:v=>{ const g=v.in_?v.a+v.b:v.a-v.b; return zonderGelijk(g,[[v.in_?v.a-v.b:v.a+v.b,v.in_?'Instappen betekent: er komen kinderen bij.':'Uitstappen betekent: er gaan kinderen af.'],[v.a,'Dat zaten er al in. Wat gebeurt er bij de halte?'],[v.b,v.in_?'Dat zijn alleen de kinderen die instappen. Tel ook de kinderen in de bus.':'Dat zijn de kinderen die uitstappen. Hoeveel zitten er nog in?'],[g+1,'Bijna. Tel nog eens precies.']]) },
  anders:v=>`Speel het na met blokjes: zet er ${v.a} neer. ${v.in_?'Leg er '+v.b+' bij.':'Haal er '+v.b+' weg.'} Hoeveel blokjes staan er nu?`
});
L({id:'G01.vlek',niv:1,dom:'G',sub:'getalbegrip',naam:'Vleksommen: wat zit onder de vlek?',verwar:['G01.splitsen'],
  uitleg:'Je weet hoeveel het samen is. Een deel zie je, een deel zit onder de vlek. Tel vanaf wat je ziet door tot het totaal.',
  gen(r){ const t=r.int(4,10), a=r.int(1,t-1); const [e,m,i]=r.pick(DINGEN); return {t,a,m,i} },
  beeld:v=>FIG.vlek(v.a,v.i),
  beeldVraag:v=>`Samen zijn het ${v.t} ${v.m}. Hoeveel ${v.m} liggen er onder de vlek?`,
  vraag:v=>`${v.a} + ? = ${v.t}`,
  antw:v=>v.t-v.a,
  stappen:v=>[st(`Je ziet er ${v.a}. Samen is ${v.t}.`),st(`Tel door van ${v.a} tot ${v.t}: dat zijn er ${v.t-v.a}`,v.t-v.a)],
  fouten:v=>zonderGelijk(v.t-v.a,[[v.t+v.a,'Je telde alles bij elkaar. Je zoekt alleen wat onder de vlek ligt.'],[v.a,'Dat zijn de plaatjes die je ziet. Wat ligt er nog onder de vlek?'],[v.t,'Dat is het totaal. Hoeveel daarvan liggen onder de vlek?'],[v.t-v.a+1,'Bijna. Begin met tellen na '+v.a+', niet bij '+v.a+'.']]),
  anders:v=>`Steek ${v.t} vingers op. Doe er ${v.a} naar beneden. Hoeveel staan er nog?`
});
L({id:'G01.huisje',niv:1,dom:'G',sub:'getalbegrip',naam:'Splitshuisjes tot 10',verwar:['G01.vlek'],
  uitleg:'In het dak staat het hele getal. Onderin staan de twee stukken. Samen zijn de twee stukken het getal in het dak.',
  gen(r){ const t=r.int(4,10), a=r.int(1,t-1), links=r.ja(); return {t,a,links} },
  vraag:v=>`Welk getal hoort in het lege kamertje?`,
  fig:v=>FIG.huisje(v.t,v.links?null:v.a,v.links?v.a:null),
  antw:v=>v.t-v.a,
  stappen:v=>[st(`In het dak: ${v.t}. Eén kamertje: ${v.a}.`),st(`${v.a} en ${v.t-v.a} is samen ${v.t}`,v.t-v.a)],
  fouten:v=>zonderGelijk(v.t-v.a,[[v.t+v.a,'Je telde het dak en het kamertje op. Samen moeten de kamertjes het dak maken.'],[v.a,'Dat getal staat al in het andere kamertje.'],[v.t-v.a+1,'Bijna. Controleer: '+v.a+' en '+(v.t-v.a+1)+' is samen '+(v.t+1)+'.']]),
  anders:v=>({tekst:`Leg ${v.t} kralen neer. Schuif er ${v.a} opzij. Hoeveel liggen er nog?`,svg:FIG.rekenrek(v.a,null)})
});
L({id:'G01.dobbel',niv:1,dom:'G',sub:'getalbegrip',naam:'Dobbelstenen: hoeveel ogen samen?',verwar:['G01.dubbel'],
  uitleg:'Op een dobbelsteen zie je de ogen in een vast patroon. Vijf ogen ken je in één keer, zonder tellen. Begin bij de grootste en tel de andere erbij.',
  gen(r){ return {a:r.int(1,6),b:r.int(1,6)} },
  vraag:v=>`Hoeveel ogen zie je samen?`,
  fig:v=>FIG.dobbel(v.a,v.b),
  antw:v=>v.a+v.b,
  stappen:v=>{ const g=Math.max(v.a,v.b),k=Math.min(v.a,v.b); return [st(`De grootste: ${g}`,g),st(`Tel ${k} verder: ${g} + ${k} = ${v.a+v.b}`,v.a+v.b)] },
  fouten:v=>zonderGelijk(v.a+v.b,[[Math.max(v.a,v.b),'Dat is maar één dobbelsteen. Tel de andere er ook bij.'],[v.a+v.b+1,'Eén te veel. Tel elk oog één keer.'],[v.a+v.b-1,'Eén te weinig. Tel nog eens.'],[2*Math.max(v.a,v.b),'Dat is het dubbele van de grootste. De andere heeft een ander aantal.']]),
  anders:v=>`Leg je vinger op elk oog en tel hardop. Of: ken je ${v.a} + ${v.b} als dubbel of bijna-dubbel?`
});
L({id:'G01.lijn20',niv:1,dom:'G',sub:'getalbegrip',naam:'De getallenlijn tot 20',
  uitleg:'Op de getallenlijn staan de getallen op volgorde. Zoek een getal dat je kent, bijvoorbeeld 10. Tel vanaf daar de streepjes.',
  gen(r){ return {x:r.pick([1,2,3,4,6,7,8,9,11,12,13,14,16,17,18,19])} },
  vraag:v=>`Bij welk getal staat de stip?`,
  fig:v=>FIG.lijn(0,20,1,[{x:v.x,label:'?'}],5),
  antw:v=>v.x,
  stappen:v=>{ const b=v.x<5?0:v.x<10?5:v.x<15?10:15; return [st(`Het dichtstbijzijnde getal links is ${b}`,b),st(`Tel ${v.x-b} streepje${v.x-b===1?'':'s'} verder: ${v.x}`,v.x)] },
  fouten:v=>zonderGelijk(v.x,[[v.x+1,'Je telde het streepje waar je begon ook mee.'],[v.x-1,'Eén streepje te weinig. Tel elk streepje na het getal.'],[20-v.x,'Je telde vanaf de rechterkant. De getallen beginnen links bij 0.']]),
  anders:v=>`Zet je vinger op 0 en tel de streepjes: 1, 2, 3, … tot je bij de stip bent.`
});
L({id:'M01.zwaar',niv:1,dom:'M',sub:'eenheden',naam:'Wegen: wat is zwaarder?',
  uitleg:'Op een weegschaal zakt de zware kant naar beneden. De lichte kant gaat omhoog.',
  gen(r){ const ZWAAR=[['🍉','de meloen'],['🐘','de olifant'],['📚','de stapel boeken'],['🎳','de bowlingbal']], LICHT=[['🍓','de aardbei'],['🐭','de muis'],['🪶','de veer'],['🎈','de ballon']];
    const z=r.pick(ZWAAR), l=r.pick(LICHT), zl=r.ja(); return {l:zl?z:l,r:zl?l:z,zl,vraagZwaar:r.ja()} },
  vraag:v=>`Kijk naar de weegschaal. Wat is ${v.vraagZwaar?'zwaarder':'lichter'}?`,
  fig:v=>FIG.weegschaal(v.l[0],v.r[0],v.zl),
  opties:v=>{ const zwaar=v.zl?v.l:v.r, licht=v.zl?v.r:v.l; const goed=v.vraagZwaar?zwaar:licht, fout=v.vraagZwaar?licht:zwaar;
    return [[goed[1],true],[fout[1],false,v.vraagZwaar?'Deze kant gaat omhoog. Dat is de lichte kant.':'Deze kant zakt naar beneden. Dat is de zware kant.'],['Ze zijn even zwaar',false,'Dan zou de weegschaal recht staan. Hij staat scheef.']] },
  anders:v=>`Doe het na met je armen: wat zwaar is, trekt je arm naar beneden.`
});

// ================= NIVEAU 2 (groep 4) =================
L({id:'G02.over10',niv:2,dom:'G',sub:'bewerkingen',naam:'Plus over de 10: eerst naar 10',verwar:['G02.onder10'],
  uitleg:'Maak eerst 10 vol. Bij 8 + 5: 8 + 2 = 10, en dan nog 3 erbij: 13. Splits het tweede getal daarvoor in twee stukjes.',
  gen(r){ const a=r.int(5,9), b=r.int(11-a,9); return {a,b} },
  beeld:v=>FIG.rekenrek(10,v.a+v.b-10),
  beeldVraag:v=>`De bovenste rij is vol: dat is 10. Hoeveel kralen zijn er samen naar links geschoven?`,
  vraag:v=>`${v.a} + ${v.b} = ?`,
  antw:v=>v.a+v.b,
  stappen:v=>[st(`Splits ${v.b} in ${10-v.a} en ${v.b-(10-v.a)}`),st(`${v.a} + ${10-v.a} = 10`,10),st(`10 + ${v.b-(10-v.a)} = ${v.a+v.b}`,v.a+v.b)],
  fouten:v=>zonderGelijk(v.a+v.b,[[v.a+v.b-10,'Je vergat de 10. Eerst 10 vol, dan komt de rest erbij.'],[v.a+v.b+1,'Eén te veel. Splits '+v.b+' in '+(10-v.a)+' en '+(v.b-(10-v.a))+'.'],[v.a+v.b-1,'Eén te weinig. Splits '+v.b+' in '+(10-v.a)+' en '+(v.b-(10-v.a))+'.']]),
  anders:v=>({tekst:`Spring eerst naar 10, dan verder.`,svg:FIG.lijn(0,20,1,[{x:v.a,label:String(v.a)},{x:10,label:'10',k:'b'}],5)})
});
L({id:'G02.onder10',niv:2,dom:'G',sub:'bewerkingen',naam:'Min onder de 10: eerst terug naar 10',verwar:['G02.over10'],
  uitleg:'Ga eerst terug naar 10. Bij 13 − 5: 13 − 3 = 10, en dan nog 2 eraf: 8.',
  gen(r){ const a=r.int(11,17), b=r.int(a-9,9); return {a,b} },
  beeld:v=>FIG.rij(v.a,'🔵',v.b),
  beeldVraag:v=>`Er waren ${v.a} knikkers. De doorgestreepte knikkers zijn weg. Hoeveel knikkers zijn er over?`,
  vraag:v=>`${v.a} − ${v.b} = ?`,
  antw:v=>v.a-v.b,
  stappen:v=>[st(`Splits ${v.b} in ${v.a-10} en ${v.b-(v.a-10)}`),st(`${v.a} − ${v.a-10} = 10`,10),st(`10 − ${v.b-(v.a-10)} = ${v.a-v.b}`,v.a-v.b)],
  fouten:v=>zonderGelijk(v.a-v.b,[[10,'Je stopte bij 10. Daarna gaat er nog '+(v.b-(v.a-10))+' af.'],[10+v.b-v.a%10,'Je haalde het kleine cijfer van het grote af. Ga eerst terug naar 10.'],[v.a-v.b+1,'Eén te veel. Tel nog eens terug.']]),
  anders:v=>({tekst:`Spring eerst terug naar 10, dan verder.`,svg:FIG.lijn(0,20,1,[{x:v.a,label:String(v.a)},{x:10,label:'10',k:'b'}],5)})
});
L({id:'G02.blokjes',niv:2,dom:'G',sub:'bewerkingen',naam:'Plus tot 100 met tientallen en losse',verwar:['G02.tot100'],
  uitleg:'Een staaf is 10. Tel eerst de staven bij elkaar (tientallen), dan de losse blokjes (eenheden).',
  gen(r){ const t1=r.int(1,5), e1=r.int(0,5), t2=r.int(1,9-t1), e2=r.int(1,9-e1); return {a:10*t1+e1,b:10*t2+e2,t1,e1,t2,e2} },
  beeld:v=>`<div style="display:flex;gap:12px;align-items:center;max-width:460px;margin:auto">${FIG.blokjes(0,v.t1,v.e1)}<b style="font-size:28px">+</b>${FIG.blokjes(0,v.t2,v.e2)}</div>`,
  beeldVraag:v=>`Hoeveel blokjes zijn het samen? Een staaf is 10.`,
  vraag:v=>`${v.a} + ${v.b} = ?`,
  antw:v=>v.a+v.b,
  stappen:v=>[st(`Tientallen: ${10*v.t1} + ${10*v.t2} = ${10*(v.t1+v.t2)}`,10*(v.t1+v.t2)),st(`Losse: ${v.e1} + ${v.e2} = ${v.e1+v.e2}`,v.e1+v.e2),st(`Samen: ${10*(v.t1+v.t2)} + ${v.e1+v.e2} = ${v.a+v.b}`,v.a+v.b)],
  fouten:v=>zonderGelijk(v.a+v.b,[[v.t1+v.t2+v.e1+v.e2,'Je telde de staven als 1. Een staaf is 10.'],[v.a+v.b+10,'Eén tiental te veel. Tel de staven nog eens.'],[v.a+v.b-10,'Eén tiental te weinig. Tel de staven nog eens.'],[10*(v.t1+v.t2),'Je vergat de losse blokjes.']]),
  anders:v=>`Zeg het hardop: ${10*v.t1} + ${10*v.t2} is ${10*(v.t1+v.t2)}. Dan nog ${v.e1+v.e2} erbij.`
});
L({id:'G02.vlek100',niv:2,dom:'G',sub:'getalbegrip',naam:'Aanvullen tot het volgende tiental',
  uitleg:'Hoeveel moet erbij om bij het volgende tiental te komen? Bij 36 naar 40: 4. Kijk naar het laatste cijfer: 6 en 4 zijn samen 10.',
  gen(r){ const t=r.int(1,9)*10, e=r.int(1,9); return {a:t-10+e,t} },
  vraag:v=>`${v.a} + ? = ${v.t}`,
  antw:v=>v.t-v.a,
  stappen:v=>[st(`Laatste cijfer van ${v.a}: ${v.a%10}`,v.a%10),st(`${v.a%10} en ${10-v.a%10} is 10, dus ${v.a} + ${v.t-v.a} = ${v.t}`,v.t-v.a)],
  fouten:v=>zonderGelijk(v.t-v.a,[[v.a%10,'Dat is het laatste cijfer van '+v.a+'. Je zoekt wat erbij moet tot '+v.t+'.'],[v.t-v.a+10,'Je ging een tiental te ver. Het volgende tiental is '+v.t+'.'],[v.t-v.a+1,'Bijna. Controleer: '+v.a+' + '+(v.t-v.a+1)+' = '+(v.t+1)+'.']]),
  anders:v=>({tekst:`Tel door op de getallenlijn tot ${v.t}.`,svg:FIG.lijn(v.t-10,v.t,1,[{x:v.a,label:String(v.a)},{x:v.t,label:String(v.t),k:'b'}],1)})
});
L({id:'G02.honderdveld',niv:2,dom:'G',sub:'getalbegrip',naam:'Het honderdveld',
  uitleg:'In het honderdveld staan de getallen van 1 tot en met 100. Eén vakje naar rechts is 1 meer. Eén vakje naar beneden is 10 meer.',
  gen(r){ let d; do{ d=r.int(12,89) }while(d%10===0||d%10===1); return {d,buur:d+r.pick([-1,1,-10,10])} },
  vraag:v=>`Welk getal hoort in het gekleurde vakje?`,
  fig:v=>FIG.honderdveld(v.d,[v.buur,10,20,30,40,50,60,70,80,90,100]),
  antw:v=>v.d,
  stappen:v=>{ const z=v.d-v.buur; return [st(`Je ziet ${v.buur}.`),st(z===1?`Eén naar rechts: ${v.buur} + 1 = ${v.d}`:z===-1?`Eén naar links: ${v.buur} − 1 = ${v.d}`:z===10?`Eén naar beneden: ${v.buur} + 10 = ${v.d}`:`Eén naar boven: ${v.buur} − 10 = ${v.d}`,v.d)] },
  fouten:v=>{ const z=v.d-v.buur; return zonderGelijk(v.d,[[Math.abs(z)===10?v.buur+Math.sign(z):v.buur+10*Math.sign(z),Math.abs(z)===10?'Naar boven of beneden is 10, niet 1.':'Naar links of rechts is 1, niet 10.'],[v.buur-z,'Je ging de andere kant op.'],[v.d+1,'Kijk welk vakje gekleurd is.']]) },
  anders:v=>`Zoek eerst de rij: alle getallen in een rij beginnen met hetzelfde tiental. Tel dan in de rij.`
});
L({id:'V02.groepjeskeer',niv:2,dom:'V',sub:'vtabel',naam:'Keersommen met groepjes',verwar:['G02.tafels'],
  uitleg:'3 × 4 betekent: 3 groepjes van 4. Tel de groepjes met sprongen: 4, 8, 12.',
  gen(r){ const g=r.int(2,5), n=r.pick([2,3,4,5,10].filter(x=>x!==g||r.ja())); const [e,m,i]=r.pick(DINGEN); return {g,n,m,i} },
  beeld:v=>FIG.groepjes(v.g,v.n,v.i),
  beeldVraag:v=>`Hoeveel ${v.m} zijn het samen?`,
  vraag:v=>`${v.g} × ${v.n} = ?`,
  antw:v=>v.g*v.n,
  stappen:v=>[st(`${v.g} groepjes van ${v.n}`),st(`Spring met ${v.n}: ${Array.from({length:v.g},(_,i)=>(i+1)*v.n).join(', ')}`,v.g*v.n)],
  fouten:v=>zonderGelijk(v.g*v.n,[[v.g+v.n,'Je deed plus. Het zijn '+v.g+' groepjes van '+v.n+': tel met sprongen van '+v.n+'.'],[v.g*v.n+v.n,'Eén groepje te veel.'],[v.g*v.n-v.n,'Eén groepje te weinig.']]),
  anders:v=>({tekst:`Teken ${v.g} rondjes en zet in elk rondje ${v.n} stippen. Tel ze.`,svg:FIG.groepjes(v.g,v.n,'⚫')})
});
L({id:'M02.digitaal',niv:2,dom:'M',sub:'tijd',naam:'Digitale klok: hele en halve uren',verwar:['M02.klok'],
  uitleg:'Op een digitale klok staan eerst de uren, dan de minuten. :00 is een heel uur. :30 is half: 7:30 is half 8.',
  gen(r){ return {u:r.int(1,11),m:r.pick([0,30])} },
  vraag:v=>`Hoe laat is het?`,
  fig:v=>FIG.digitaal(v.u,v.m),
  opties:v=>{ const g=uurTekst(v.u,v.m); return uniekOpties(g,[[v.m===30?'half '+v.u:uurTekst(v.u+1,0),v.m===30?'Half betekent: een half uur vóór het volgende uur. 7:30 is half 8.':'Er staat :00. Dat is precies '+v.u+' uur.'],[uurTekst(v.u,v.m===30?0:30),v.m===30?':30 is niet heel. Het is half.':':00 is niet half. Het is een heel uur.'],[v.m===30?'30 over '+v.u:'half '+v.u,v.m===30?'We zeggen half '+(v.u%12+1)+', niet 30 over '+v.u+'.':'Half '+v.u+' staat op de klok als '+(v.u-1||12)+':30.']]) },
  anders:v=>({tekst:'Zo ziet dezelfde tijd eruit op een klok met wijzers.',svg:FIG.klok(v.u,v.m)})
});

// Wat nieuw is, telt voor bestaande leerlingen pas mee zodra het geoefend is (zie n13.js).
LDS.slice(NIEUW_BEELD_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,9) });

// Bestaande leerdoelen van groep 3 en 4 krijgen ook de opbouw van plaatje naar som.
LD['G01.plusmin'].beeld=v=>v.op==='+'?(v.a<=10&&v.b<=10?FIG.samen(v.a,v.b,v.i):''):FIG.rij(v.a,v.i,v.b);   // te veel plaatjes past niet: dan alleen de som
LD['G01.plusmin'].beeldVraag=v=>v.op==='+'?`${v.k} heeft ${v.a} ${v.m} en krijgt er ${v.b} bij. Hoeveel ${v.m} zijn het samen?`:`${v.k} had ${v.a} ${v.m}. De doorgestreepte ${v.m} geeft ${v.k} weg. Hoeveel ${v.m} zijn er over?`;
LD['G01.dubbel'].beeld=v=>FIG.samen(v.a,v.b,'🔵');
LD['G01.dubbel'].beeldVraag=v=>`Hoeveel knikkers zijn het samen?`;

// ===== Begin groep 3: de eerste stap onder niveau 1 =====
// Wat een kind aan het begin van groep 3 al kan of nu leert (SLO-tussendoelen gecijferdheid, eind groep 2 en begin groep 3):
// tellen tot 10 en verder, hoeveelheden in één keer zien (dobbelsteen, vingers), meer en minder, getallen ervoor en erna,
// eerlijk verdelen met kleine aantallen, lengtes vergelijken, vormen herkennen en patronen voortzetten.
// Leerdoelen met `begin: true` horen bij niveau 1, maar komen eerst: de instaptoets van groep 3 begint hier,
// en bij het oefenen krijgen ze voorrang zolang ze nog niet goed gaan.
const NIEUW_BEGIN_LDS=LDS.length;
const BEGIN_DING=[['appel','appels','🍎'],['bal','ballen','⚽'],['ster','sterren','⭐'],['vis','vissen','🐟'],['eend','eenden','🦆'],['bloem','bloemen','🌼']];
const telWoord = n => ['nul','een','twee','drie','vier','vijf','zes','zeven','acht','negen','tien'][n];
FIG.vormen=lijst=>{ let o=''; lijst.forEach((v,i)=>{ const x=40+(i%6)*70, y=40+Math.floor(i/6)*70;
  if(v==='rondje') o+=`<circle cx="${x}" cy="${y}" r="24" class="vlak a"/>`;
  else if(v==='vierkant') o+=`<rect x="${x-22}" y="${y-22}" width="44" height="44" class="vlak b"/>`;
  else o+=`<polygon points="${x},${y-26} ${x+26},${y+20} ${x-26},${y+20}" class="vlak c"/>` });
  return FIG.wrap(o,Math.min(6,lijst.length)*70+10,Math.ceil(lijst.length/6)*70+10,'style="max-width:440px"') };
FIG.torens=hs=>{ let o=''; hs.forEach((h,i)=>{ const x=30+i*90; for(let k=0;k<h;k++) o+=`<rect x="${x}" y="${200-(k+1)*22}" width="50" height="20" rx="3" class="vlak ${['a','b','c'][i%3]}"/>`; o+=FIG.t(x+25,224,'ABC'[i],{fs:18}) });
  return FIG.wrap(o,30+hs.length*90,232,'style="max-width:320px"') };

L({id:'G00.hoeveel',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Hoeveel zie je? Tellen tot 10',
  uitleg:'Wijs elk plaatje één keer aan en tel hardop mee. Het laatste getal dat je zegt, is hoeveel het er zijn. Een rijtje van vijf zie je in één keer.',
  gen(r){ const [e,m,i]=r.pick(BEGIN_DING); return {n:r.int(3,10),m,i} },
  vraag:v=>`Hoeveel ${v.m} zie je?`,
  fig:v=>FIG.rij(v.n,v.i),
  antw:v=>v.n,
  stappen:v=>[st(v.n>5?`Eerst een rijtje van 5`:`Tel: ${Array.from({length:v.n},(_,k)=>k+1).join(', ')}`,v.n>5?5:v.n),st(v.n>5?`5 en nog ${v.n-5} is ${v.n}`:`Het zijn er ${v.n}`,v.n)],
  fouten:v=>[[v.n+1,'Je telde er één te veel. Wijs elk plaatje één keer aan.'],[v.n-1,'Je bent er één vergeten. Wijs elk plaatje aan.'],[v.n>5?5:v.n+2,v.n>5?'Dat is alleen het eerste rijtje. Tel de rest erbij.':'Tel nog eens, langzaam.']],
  anders:v=>`Leg je vinger op het eerste plaatje. Zeg "een". Schuif door naar het volgende en zeg "twee". Ga zo door tot het laatste plaatje.`
});
L({id:'G00.dobbel',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Dobbelsteen: zie je het meteen?',verwar:['G00.hoeveel'],
  uitleg:'De ogen op een dobbelsteen staan altijd op dezelfde plek. Vijf is een kruisje met een stip in het midden. Als je de plaatjes kent, hoef je niet te tellen.',
  gen(r){ return {a:r.int(1,6)} },
  vraag:v=>`Hoeveel ogen gooide je?`,
  fig:v=>FIG.dobbel(v.a),
  antw:v=>v.a,
  stappen:v=>[st(`Tel de ogen: ${Array.from({length:v.a},(_,k)=>k+1).join(', ')}`,v.a)],
  fouten:v=>zonderGelijk(v.a,[[v.a+1,'Eén te veel. Tel elk oog één keer.'],[Math.max(1,v.a-1),'Eén te weinig. Kijk ook naar het midden.'],[7-v.a,'Dat is de onderkant van de dobbelsteen. Tel de ogen die je ziet.']]),
  anders:v=>`Wijs elk oog aan en tel hardop. Probeer het daarna te zien zonder tellen.`
});
L({id:'G00.meer',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Meer of minder?',
  uitleg:'Meer betekent: het grootste aantal. Leg de plaatjes in gedachten naast elkaar. Waar blijven er over? Daar zijn er meer.',
  gen(r){ const [a,b]=r.shuffle(BEGIN_DING).slice(0,2); let x,y; do{ x=r.int(2,9); y=r.int(2,9) }while(Math.abs(x-y)<2); return {a,b,x,y,w:r.ja()?'meer':'minder'} },
  vraag:v=>`Zijn er ${v.w} ${v.a[1]} of ${v.w} ${v.b[1]}?`,
  fig:v=>FIG.rij(v.x,v.a[2])+FIG.rij(v.y,v.b[2]),
  opties:v=>{ const meerA=v.x>v.y, goedA=v.w==='meer'?meerA:!meerA; return [[`${v.w[0].toUpperCase()+v.w.slice(1)} ${v.a[1]}`,goedA,goedA?'':`Tel ze allebei. Er zijn ${v.x} ${v.a[1]} en ${v.y} ${v.b[1]}.`],[`${v.w[0].toUpperCase()+v.w.slice(1)} ${v.b[1]}`,!goedA,!goedA?'':`Tel ze allebei. Er zijn ${v.x} ${v.a[1]} en ${v.y} ${v.b[1]}.`],['Evenveel',false,`Het is niet evenveel: er zijn ${v.x} ${v.a[1]} en ${v.y} ${v.b[1]}.`]] },
  anders:v=>`Tel de ${v.a[1]}: ${v.x}. Tel de ${v.b[1]}: ${v.y}. Welk getal is groter? Daar zijn er meer.`
});
L({id:'G00.erna',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Welk getal komt erna of ervoor? (tot 10)',verwar:['G00.hoeveel'],
  uitleg:'Tel hardop vanaf 1. Het getal erna is één meer. Het getal ervoor is één minder.',
  gen(r){ const t=r.ja(.65)?'na':'voor'; return {t,x:t==='na'?r.int(1,9):r.int(2,10)} },
  vraag:v=>v.t==='na'?`Welk getal komt na ${v.x}?`:`Welk getal komt vóór ${v.x}?`,
  fig:v=>FIG.lijn(0,10,1,[{x:v.x,label:String(v.x)}],1),
  antw:v=>v.t==='na'?v.x+1:v.x-1,
  stappen:v=>[st(`Tel: ${Array.from({length:Math.min(v.x+1,10)},(_,k)=>k+1).join(', ')}`),st(`${v.t==='na'?'Na':'Vóór'} ${v.x} komt ${v.t==='na'?v.x+1:v.x-1}`,v.t==='na'?v.x+1:v.x-1)],
  fouten:v=>[[v.t==='na'?v.x-1:v.x+1,v.t==='na'?'Dat getal komt juist ervoor. Erna is één meer.':'Dat getal komt juist erna. Ervoor is één minder.'],[v.x,'Dat is hetzelfde getal. Tel één verder.'],[v.t==='na'?v.x+2:v.x-2,'Dat is twee stapjes. Je zoekt het getal direct ernaast: één stapje.']].filter(x=>x[0]>=0&&x[0]<=11),
  anders:v=>`Kijk op de getallenlijn. ${v.t==='na'?'Eén stapje naar rechts':'Eén stapje naar links'} vanaf ${v.x}.`
});
L({id:'G00.vingers',niv:1,begin:true,dom:'G',sub:'getalbegrip',naam:'Vingers: vijf en nog wat',verwar:['G00.dobbel'],
  uitleg:'Een hele hand is vijf. Je hoeft die vingers niet te tellen. Tel daarna de andere vingers erbij: vijf, zes, zeven.',
  gen(r){ return {n:r.int(5,10)} },
  vraag:v=>`Hoeveel vingers steken er omhoog?`,
  fig:v=>{ const H={1:'☝️',2:'✌️',3:'🤟',4:'🖖',5:'🖐️'}; return FIG.wrap(`<text x="10" y="60" font-size="56">🖐️</text>${v.n>5?`<text x="90" y="60" font-size="56">${H[v.n-5]}</text>`:''}`,180,76,'style="max-width:200px"') },
  antw:v=>v.n,
  stappen:v=>[st('Een hele hand is 5',5),st(v.n>5?`5 en nog ${v.n-5} is ${v.n}`:'Er is geen tweede hand',v.n)],
  fouten:v=>[[v.n-5||6,v.n>5?'Kijk ook naar de eerste hand. Die is 5.':'Tel de vingers van één hand.'],[v.n+1,'Eén te veel. Een hele hand is precies 5.'],[5,'Dat is één hand. Tel de andere vingers erbij.']].filter(x=>x[0]!==v.n),
  anders:v=>`Steek zelf ${v.n} vingers op. Eerst een hele hand: dat is 5.${v.n>5?` Dan nog ${v.n-5} erbij.`:''}`
});
L({id:'V00.eerlijk',niv:1,begin:true,dom:'V',sub:'vtabel',naam:'Eerlijk delen met twee',
  uitleg:'Eerlijk delen betekent: iedereen krijgt evenveel. Geef om de beurt één: één voor jou, één voor mij.',
  gen(r){ const [e,m,i]=r.pick(SNOEP); const a=kind(r); let b; do{ b=kind(r) }while(b===a); return {n:r.pick([2,4,6,8,10]),m,i,a,b} },
  vraag:v=>`${v.a} en ${v.b} delen ${v.n} ${v.m} eerlijk. Hoeveel krijgt ieder?`,
  fig:v=>FIG.stapel(v.n,v.i),
  antw:v=>v.n/2,
  stappen:v=>[st('Om de beurt één geven'),st(`${v.n} eerlijk delen met twee: ieder ${v.n/2}`,v.n/2)],
  fouten:v=>[[v.n,'Dat zijn ze allemaal. Ze moeten ze samen delen.'],[v.n/2+1,'Dan krijgt de ander er minder. Eerlijk is evenveel.'],[Math.max(1,v.n/2-1),'Dan blijven er over. Geef ze allemaal weg.']].filter(x=>x[0]!==v.n/2),
  anders:v=>`Pak ${v.n} blokjes. Leg ze om de beurt neer: één links, één rechts. Hoeveel liggen er links?`
});
L({id:'M00.hoogst',niv:1,begin:true,dom:'M',sub:'meetkunde',naam:'Welke toren is het hoogst of het laagst?',
  uitleg:'Zet de torens in gedachten naast elkaar. De hoogste komt het verst omhoog. De laagste is het kleinst.',
  gen(r){ const hs=r.shuffle([2,3,4,5,6,7,8]).slice(0,3); return {hs,w:r.ja()?'hoogst':'laagst'} },
  vraag:v=>`Welke toren is het ${v.w}?`,
  fig:v=>FIG.torens(v.hs),
  opties:v=>{ const g=v.w==='hoogst'?Math.max(...v.hs):Math.min(...v.hs); return v.hs.map((h,i)=>[`Toren ${'ABC'[i]}`,h===g,h===g?'':`Toren ${'ABC'[i]} heeft ${h} blokken. Kijk welke toren ${v.w==='hoogst'?'het verst omhoog komt':'het kleinst is'}.`]) },
  anders:v=>`Tel de blokken van elke toren: ${v.hs.map((h,i)=>'ABC'[i]+' heeft '+h).join(', ')}.`
});
L({id:'M00.vormen',niv:1,begin:true,dom:'M',sub:'meetkunde',naam:'Rondjes, vierkanten en driehoeken',
  uitleg:'Een rondje is helemaal rond. Een vierkant heeft vier rechte kanten die even lang zijn. Een driehoek heeft drie punten.',
  gen(r){ const soort=r.pick(['rondje','vierkant','driehoek']); const n=r.int(2,5); const rest=r.int(3,6); const lijst=r.shuffle(Array(n).fill(soort).concat(Array.from({length:rest},()=>r.pick(['rondje','vierkant','driehoek'].filter(x=>x!==soort))))); return {soort,n,lijst} },
  vraag:v=>`Hoeveel ${({rondje:'rondjes',vierkant:'vierkanten',driehoek:'driehoeken'})[v.soort]} zie je?`,
  fig:v=>FIG.vormen(v.lijst),
  antw:v=>v.n,
  stappen:v=>[st(`Zoek alleen de ${({rondje:'rondjes',vierkant:'vierkanten',driehoek:'driehoeken'})[v.soort]}`),st(`Het zijn er ${v.n}`,v.n)],
  fouten:v=>[[v.lijst.length,'Je telde alle vormen. Tel alleen deze vorm.'],[v.n+1,'Eén te veel. Kijk goed naar de vorm.'],[v.n-1,'Je bent er één vergeten.']].filter(x=>x[0]!==v.n&&x[0]>0),
  anders:v=>`Wijs alle ${({rondje:'rondjes',vierkant:'vierkanten',driehoek:'driehoeken'})[v.soort]} één voor één aan en tel mee.`
});
L({id:'B00.rij',niv:1,begin:true,dom:'B',sub:'formules',naam:'Wat komt hierna? Patronen met plaatjes',
  uitleg:'Kijk wat er steeds terugkomt. Zeg het hardop: appel, bal, appel, bal... Dan hoor je wat er hierna komt.',
  gen(r){ const d=r.shuffle(BEGIN_DING).slice(0,3); const p=r.pick([[0,1],[0,1],[0,0,1],[0,1,2],[0,1,1]]); const len=p.length*2+r.int(0,p.length-1); return {d,p,len} },
  vraag:v=>`Wat komt hierna?`,
  fig:v=>FIG.wrap(Array.from({length:v.len},(_,k)=>`<text x="${8+k*40}" y="40" font-size="30">${v.d[v.p[k%v.p.length]][2]}</text>`).join('')+`<text x="${8+v.len*40}" y="40" font-size="30">❓</text>`,v.len*40+50,56),
  opties:v=>{ const g=v.p[v.len%v.p.length]; const gebruikt=[...new Set(v.p)]; const andere=[0,1,2].filter(x=>x!==g); return [[v.d[g][2]+' '+v.d[g][0],true]].concat(andere.map(x=>[v.d[x][2]+' '+v.d[x][0],false,gebruikt.includes(x)?'Zeg het rijtje hardop en ga één verder.':'Dit plaatje zit niet in het rijtje.'])) },
  anders:v=>`Zeg het rijtje hardop: ${Array.from({length:v.len},(_,k)=>v.d[v.p[k%v.p.length]][0]).join(', ')}... Wat zeg je daarna?`
});
L({id:'B00.plek',niv:1,begin:true,dom:'B',sub:'tabellen',naam:'De eerste, de tweede, de derde',
  uitleg:'Tel vanaf het begin van de rij: de eerste, de tweede, de derde. Het begin is links.',
  gen(r){ const dieren=r.shuffle([['het konijn','🐰'],['de kip','🐔'],['de vis','🐟'],['de eend','🦆'],['de poes','🐱']]).slice(0,5); return {dieren,p:r.int(1,5)} },
  vraag:v=>`De rij begint links. Op welke plek staat ${v.dieren[v.p-1][0]}?`,
  fig:v=>FIG.wrap(v.dieren.map((d,k)=>`<text x="${10+k*56}" y="44" font-size="38">${d[1]}</text>`).join('')+`<line x1="10" y1="58" x2="290" y2="58" class="ax"/>`,300,64,'style="max-width:340px"'),
  antw:v=>v.p,
  stappen:v=>[st('Begin links met tellen'),st(`${v.dieren[v.p-1][0][0].toUpperCase()+v.dieren[v.p-1][0].slice(1)} staat op plek ${v.p}`,v.p)],
  fouten:v=>[[6-v.p,'Je begon rechts. De rij begint links.'],[v.p+1,'Eén te ver. Tel vanaf het eerste dier.'],[v.p-1,'Eén te weinig. Het eerste dier is plek 1.']].filter(x=>x[0]!==v.p&&x[0]>0),
  anders:v=>`Wijs het eerste dier links aan en zeg "een". Wijs het volgende aan en zeg "twee". Ga door tot ${v.dieren[v.p-1][0]}.`
});
LDS.slice(NIEUW_BEGIN_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,10) });

// ===== Niveau 2 · 1S · ongeveer groep 8 =====
const c2e = c => rondaf(c/100,2);   // centen → euro
// ---------- Getallen ----------
L({id:'G2.wisselgeld',niv:6,dom:'G',sub:'komma',naam:'Rekenen met geld: optellen en wisselgeld',verwar:['G2.kommakeer'],
  uitleg:'Zet bij geld de komma\'s onder elkaar, of reken in centen. € 4,35 is 435 cent. Wisselgeld = betaald − totaal.',
  gen(r){ const e=r.shuffle(CTX.eten).slice(0,2); const a=r.int(150,690), b=r.int(120,480); const tot=a+b; const bet=tot<1000?1000:2000; return {e,a,b,bet} },
  vraag:v=>`Je koopt een ${v.e[0][0]} van ${eur(c2e(v.a))} en een ${v.e[1][0]} van ${eur(c2e(v.b))}. Je betaalt met een briefje van ${eur(v.bet/100)}. Hoeveel wisselgeld krijg je?`,
  antw:v=>c2e(v.bet-v.a-v.b), eenheid:'€',
  stappen:v=>[st(`Totaal: ${eur(c2e(v.a))} + ${eur(c2e(v.b))} = ${eur(c2e(v.a+v.b))}`,c2e(v.a+v.b)),st(`Wisselgeld: ${eur(v.bet/100)} − ${eur(c2e(v.a+v.b))} = ${eur(c2e(v.bet-v.a-v.b))}`,c2e(v.bet-v.a-v.b))],
  fouten:v=>[[c2e(v.a+v.b),'Dat is wat je moet betalen. De vraag is hoeveel je terugkrijgt.'],[c2e(v.bet-v.a),'Je bent het tweede product vergeten.'],[c2e(v.bet-v.a-v.b+100),'Let op bij het lenen: tel na met optellen vanaf het totaal.']],
  anders:v=>`Tel op vanaf het totaal, zoals een kassamedewerker: van ${eur(c2e(v.a+v.b))} naar een rond bedrag, en dan door naar ${eur(v.bet/100)}. Alles wat je erbij telt, is je wisselgeld.`,
  waarom:{vraag:'Waarom reken je eerst het totaal uit?',opties:['Het wisselgeld is het verschil tussen wat je betaalt en wat alles samen kost.','Omdat je anders te veel betaalt.','Omdat je altijd eerst optelt en dan pas aftrekt, dat is de regel.']}
});
L({id:'G2.kommakeer',niv:6,dom:'G',sub:'komma',naam:'Kommagetal keer een heel getal',verwar:['G2.wisselgeld'],
  uitleg:'Reken eerst zonder komma, en zet de komma daarna terug. Schat ook: € 1,35 × 12 is ongeveer € 1 × 12 + nog wat, dus iets meer dan € 12.',
  gen(r){ const p=r.int(105,395), n=r.int(4,15); return {p,n,c:r.pick([['Een busrit kost','Je reist','keer. Hoeveel betaal je in totaal?'],['Een pak sap kost','Voor het klassenfeest koop je','pakken. Wat kost dat samen?'],['Een lot voor de loterij van het schoolfeest kost','Je verkoopt','loten. Hoeveel geld haal je op?']])} },
  vraag:v=>`${v.c[0]} ${eur(c2e(v.p))}. ${v.c[1]} ${v.n} ${v.c[2]}`,
  antw:v=>c2e(v.p*v.n), eenheid:'€',
  stappen:v=>[st(`Zonder komma: ${v.p} × ${v.n} = ${v.p*v.n}`,v.p*v.n),st(`Komma terug (2 cijfers achter de komma): ${eur(c2e(v.p*v.n))}`,c2e(v.p*v.n)),st(`Schatting: ongeveer ${Math.round(v.p/100)} × ${v.n} = ${Math.round(v.p/100)*v.n}, dat past.`)],
  stapVrij:true,
  fouten:v=>[[c2e(v.p*v.n)*10,'De komma staat op de verkeerde plek. Schat eerst: hoeveel ongeveer?'],[c2e(v.p*v.n)/10,'De komma staat op de verkeerde plek. Schat eerst: hoeveel ongeveer?'],[Math.floor(v.p/100)*v.n+(v.p%100)*v.n/100/10,'Je hebt de euro\'s en centen niet goed samengenomen.']],
  anders:v=>`Splits het bedrag: ${eur(Math.floor(v.p/100))} × ${v.n} = ${eur(Math.floor(v.p/100)*v.n)} en ${v.p%100} cent × ${v.n} = ${(v.p%100)*v.n} cent = ${eur(c2e((v.p%100)*v.n))}. Samen ${eur(c2e(v.p*v.n))}.`
});
const BREUKEN2=[[1,2],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,10],[3,10],[7,10],[1,8],[3,8],[1,20],[1,25]];
L({id:'G2.breukkomma',niv:6,dom:'G',sub:'breuken',naam:'Breuk, kommagetal en procent',verwar:['V2.procent'],dec:3,
  uitleg:'Een breuk is een deling: 3/5 = 3 : 5 = 0,6. Een kommagetal maak je een procent door keer 100: 0,6 = 60%.',
  gen(r){ const [t,n]=r.pick(BREUKEN2); return {t,n,naar:r.pick(['komma','procent'])} },
  vraag:v=>v.naar==='komma'?`Schrijf ${breuk(v.t,v.n)} als kommagetal.`:`Hoeveel procent is ${breuk(v.t,v.n)}?`,
  antw:v=>v.naar==='komma'?rondaf(v.t/v.n,3):rondaf(100*v.t/v.n,2), eenheid:v=>v.naar==='procent'?'%':'',
  stappen:v=>[st(`${breuk(v.t,v.n)} = ${v.t} : ${v.n}`),st(`${v.t} : ${v.n} = ${nl(v.t/v.n)}`,rondaf(v.t/v.n,3)),...(v.naar==='procent'?[st(`${nl(v.t/v.n)} × 100 = ${nl(100*v.t/v.n)}%`,rondaf(100*v.t/v.n,2))]:[])],
  fouten:v=>v.naar==='komma'?[[+(v.t+'.'+v.n),'Je schreef teller en noemer achter elkaar. Een breuk is een deling.'],[rondaf(v.n/v.t,3),'Je deelde de noemer door de teller. Het is teller : noemer.'],[rondaf(v.t/v.n*10,3),'Kijk naar de plaats van de komma.']]:[[v.t,'Je nam de teller als procent. Reken eerst teller : noemer uit.'],[rondaf(v.t/v.n,3),'Dat is het kommagetal. Voor procent doe je nog keer 100.'],[rondaf(100*v.n/v.t,2),'Je deelde de noemer door de teller.']],
  anders:v=>({tekst:`Maak de noemer 100: ${breuk(v.t,v.n)} = ${breuk(v.t*100/v.n,100)}. Dat is ${nl(100*v.t/v.n)} van de 100, dus ${nl(100*v.t/v.n)}% en ${nl(v.t/v.n)}.`,svg:FIG.strook(v.t,v.n,`${v.t} van de ${v.n} = ${nl(100*v.t/v.n)}%`)}),
  koppel:(v,r)=>{ const k=r.shuffle(BREUKEN2).slice(0,4); return {vraag:'Koppel elke breuk aan het juiste procent.',paren:k.map(([t,n])=>[`${t}/${n}`,nl(100*t/n)+'%'])} }
});
L({id:'G2.delenrest',niv:6,dom:'G',sub:'bewerkingen',naam:'Delen met rest: wat betekent de rest?',
  uitleg:'Bij delen met rest moet je nadenken over de context. Moet iedereen mee? Dan rond je naar boven af. Gaat het om volle dozen? Dan rond je naar beneden af.',
  gen(r){ const wat=r.pick(['boven','beneden']); let a,b; do{ b=r.pick([6,8,12,15,24,30,40,50]); a=r.int(3*b,9*b) }while(a%b===0); return {a,b,wat} },
  vraag:v=>v.wat==='boven'?`Op schoolreis gaan ${v.a} leerlingen en docenten. In een bus passen ${v.b} personen. Hoeveel bussen zijn er nodig?`:`Een fabriek maakt ${v.a} repen. In een doos gaan er ${v.b}. Hoeveel volle dozen kun je maken?`,
  antw:v=>v.wat==='boven'?Math.ceil(v.a/v.b):Math.floor(v.a/v.b),
  stappen:v=>[st(`${v.a} : ${v.b} = ${Math.floor(v.a/v.b)} rest ${v.a%v.b}`,Math.floor(v.a/v.b)),st(v.wat==='boven'?`De rest (${v.a%v.b} personen) moet ook mee, dus 1 bus extra.`:`De rest (${v.a%v.b} repen) is geen volle doos.`),st(`Antwoord: ${v.wat==='boven'?Math.ceil(v.a/v.b):Math.floor(v.a/v.b)}`,v.wat==='boven'?Math.ceil(v.a/v.b):Math.floor(v.a/v.b))],
  fouten:v=>[[v.wat==='boven'?Math.floor(v.a/v.b):Math.ceil(v.a/v.b),v.wat==='boven'?'Dan blijven er '+(v.a%v.b)+' mensen thuis. Iedereen moet mee.':'De laatste doos is niet vol.'],[rondaf(v.a/v.b,2),'Een halve bus of doos bestaat niet. Kijk wat de rest betekent.'],[v.a%v.b,'Dat is de rest, niet het antwoord.']],
  anders:v=>`Vul de ${v.wat==='boven'?'bussen':'dozen'} één voor één: ${Math.floor(v.a/v.b)} keer ${v.b} = ${Math.floor(v.a/v.b)*v.b}. Er blijven er ${v.a%v.b} over. ${v.wat==='boven'?'Die moeten ook mee, dus nog een bus.':'Die passen niet in een volle doos.'}`
});
// ---------- Verhoudingen ----------
L({id:'V2.vtabel',niv:6,dom:'V',sub:'vtabel',naam:'Verhoudingstabel met gewicht en prijs',verwar:['V2.procent'],
  uitleg:'Kies handige tussenstappen in de tabel: halveren, verdubbelen, keer 10 of delen door 10. Boven en onder doe je hetzelfde.',
  gen(r){ let g,p,t; do{ g=r.pick([100,200,250,500]); p=r.int(12,90)*10; t=r.pick([150,300,400,600,750,1000,1250,1500]) }while(t===g||(p*t)%g!==0||(p*50)%g!==0); return {g,p,t,w:r.pick(['kaas','studentenhaver','snoep uit de schepbak','pindakaas'])} },
  vraag:v=>`${v.g} gram ${v.w} kost ${eur(c2e(v.p))}. Hoeveel kost ${nl(v.t)} gram?`,
  antw:v=>c2e(v.p*v.t/v.g), eenheid:'€',
  stappen:v=>[st(`${v.g} g kost ${eur(c2e(v.p))}`,c2e(v.p)),st(`50 g kost ${eur(c2e(v.p*50/v.g))}`,c2e(v.p*50/v.g)),st(`${nl(v.t)} g = ${v.t/50} × 50 g: ${v.t/50} × ${eur(c2e(v.p*50/v.g))} = ${eur(c2e(v.p*v.t/v.g))}`,c2e(v.p*v.t/v.g))],
  tabel:v=>({kop:['Gram','Prijs (€)'],rijen:[[v.g,c2e(v.p)],[50,c2e(v.p*50/v.g)],[v.t,c2e(v.p*v.t/v.g)]],leeg:[[1,1],[2,1]]}),
  fouten:v=>[[c2e(v.p)+(v.t-v.g)/100,'Je telde iets op. In een verhoudingstabel vermenigvuldig of deel je.'],[c2e(v.p*v.t/v.g)*10,'Kijk naar de komma: schat eerst of het antwoord kan kloppen.'],[c2e(v.p*v.g/v.t),'Je hebt de verhouding omgedraaid. Meer gram is duurder.']],
  anders:v=>({tekst:'Zet het in een verhoudingstabel en ga via 50 gram.',tabel:{kop:['Gram','Prijs (€)'],rijen:[[v.g,c2e(v.p)],[50,c2e(v.p*50/v.g)],[v.t,c2e(v.p*v.t/v.g)]]}})
});
L({id:'V2.procent',niv:6,dom:'V',sub:'procent',naam:'Procent van een aantal',verwar:['G2.breukkomma','V2.vtabel'],
  uitleg:'Reken via 10% of 1%. 10% is delen door 10. Daarna kun je verdubbelen, halveren of optellen. 35% = 3 × 10% + 5%.',
  gen(r){ let p,y; do{ p=r.pick([5,15,20,30,35,40,45,60,65,75,80]); y=r.int(4,30)*20 }while((y*p)%100!==0); return {p,y,c:r.pick([['Van de','leerlingen op school komt','met de fiets. Hoeveel leerlingen zijn dat?'],['Een filmpje heeft','views. Van de kijkers kijkt','het tot het einde. Hoeveel kijkers zijn dat?'],['Bij een sporttoernooi doen','spelers mee;','is jonger dan 14. Hoeveel spelers zijn dat?']])} },
  vraag:v=>`${v.c[0]} ${nl(v.y)} ${v.c[1]} ${v.p}% ${v.c[2]}`,
  antw:v=>v.y*v.p/100,
  stappen:v=>[st(`100% = ${nl(v.y)}`,v.y),st(`10% = ${nl(v.y)} : 10 = ${nl(v.y/10)}`,v.y/10),st(`${v.p}% = ${nl(v.p/10)} × ${nl(v.y/10)} = ${nl(v.y*v.p/100)}`,v.y*v.p/100)],
  tabel:v=>({kop:['Procent','Aantal'],rijen:[[100,v.y],[10,v.y/10],[5,v.y/20],[v.p,v.y*v.p/100]],leeg:[[1,1],[3,1]]}),
  fouten:v=>[[v.p,'Procent is een deel van het geheel. Reken uit hoeveel '+v.p+'% van '+v.y+' is.'],[v.y-v.y*v.p/100,'Dat is het andere deel (100% − '+v.p+'%).'],[rondaf(v.y/v.p,1),'Je deelde door het percentage. Reken via 10% of 1%.']],
  anders:v=>({tekst:`Gebruik een strook van 100%. Verdeel hem in stukjes van 10%. Eén stukje is ${nl(v.y/10)}.`,svg:FIG.balk([{w:v.p,label:`${v.p}% = ${nl(v.y*v.p/100)}`,k:'b'},{w:100-v.p,label:'',k:'zacht'}],`100% = ${nl(v.y)}`)})
});
L({id:'V2.schaal',niv:6,dom:'V',sub:'schaal',naam:'Schaal op een kaart',
  uitleg:'Schaal 1 : 50 000 betekent: 1 cm op de kaart is 50 000 cm in het echt. 100 000 cm is 1 km, dus 50 000 cm = 0,5 km.',
  gen(r){ const s=r.pick([10000,20000,25000,50000,100000,200000]); const cm=r.int(2,12); const [a,b]=r.pick(CTX.stad); return {s,cm,a,b,wat:r.pick(['fietsroute','wandeling','looproute naar school'])} },
  vraag:v=>`Op een kaart met schaal 1 : ${nl(v.s)} is een ${v.wat} ${v.cm} cm lang. Hoeveel kilometer is dat in het echt?`,
  fig:v=>FIG.meetlat(v.cm,`${v.cm} cm op de kaart`),
  antw:v=>rondaf(v.cm*v.s/100000,2), eenheid:'km',
  stappen:v=>[st(`1 cm op de kaart = ${nl(v.s)} cm in het echt`,v.s),st(`${nl(v.s)} cm = ${nl(v.s/100000)} km`,v.s/100000),st(`${v.cm} × ${nl(v.s/100000)} = ${nl(v.cm*v.s/100000)} km`,rondaf(v.cm*v.s/100000,2))],
  fouten:v=>[[v.cm*v.s/1000,'Van cm naar km deel je door 100 000, niet door 1000.'],[v.cm*v.s/100,'Dat is het aantal meter. De vraag is in km.'],[v.cm*v.s/10000000,'Van cm naar km deel je door 100 000.']],
  anders:v=>({tekst:'Maak een verhoudingstabel van kaart naar werkelijkheid.',tabel:{kop:['Kaart (cm)','Echt (cm)','Echt (km)'],rijen:[[1,v.s,v.s/100000],[v.cm,v.cm*v.s,v.cm*v.s/100000]]}}),
  sab:v=>({intro:`Op een kaart met schaal 1 : ${nl(v.s)} meet Daan ${v.cm} cm. Hij rekent uit hoeveel km dat is.`,
    stappen:[`1 cm op de kaart is ${nl(v.s)} cm in het echt.`,`${v.cm} cm is dus ${v.cm} × ${nl(v.s)} = ${nl(v.cm*v.s)} cm.`,`${nl(v.cm*v.s)} cm : 1000 = ${nl(v.cm*v.s/1000)} km.`,`Antwoord: ${nl(v.cm*v.s/1000)} km.`],
    fout:2,juist:rondaf(v.cm*v.s/100000,2),eenheid:'km',vraag:'Hoeveel km is het echt?',uitleg:'Van cm naar km deel je door 100 000 (100 cm in een meter, 1000 m in een km). Daan deelde maar door 1000.',
    goed:[`${v.cm} × ${nl(v.s)} = ${nl(v.cm*v.s)} cm`,`${nl(v.cm*v.s)} cm : 100 = ${nl(v.cm*v.s/100)} m`,`${nl(v.cm*v.s/100)} m : 1000 = ${nl(v.cm*v.s/100000)} km`]})
});
// ---------- Meten en meetkunde ----------
const EENH2=[['l','ml',1000],['l','dl',10],['l','cl',100],['kg','g',1000],['m','cm',100],['km','m',1000],['cm','mm',10]];
L({id:'M2.eenheden',niv:6,dom:'M',sub:'eenheden',naam:'Omrekenen met kommagetallen',dec:3,
  uitleg:'Gebruik het "trappetje": l → dl → cl → ml, telkens keer 10. Naar beneden (kleiner) keer, naar boven (groter) delen.',
  gen(r){ const e=r.pick(EENH2); const naarKlein=r.ja(); const groot=r.pick([0.25,0.5,0.75,1.2,1.5,2.5,0.4,3.6,0.08]); return {e,naarKlein,groot,klein:rondaf(groot*e[2],3)} },
  vraag:v=>v.naarKlein?`Hoeveel ${v.e[1]} is ${nl(v.groot)} ${v.e[0]}?`:`Hoeveel ${v.e[0]} is ${nl(v.klein)} ${v.e[1]}?`,
  antw:v=>v.naarKlein?v.klein:v.groot, eenheid:v=>v.naarKlein?v.e[1]:v.e[0],
  stappen:v=>[st(`1 ${v.e[0]} = ${nl(v.e[2])} ${v.e[1]}`,v.e[2]),st(v.naarKlein?`${nl(v.groot)} × ${nl(v.e[2])} = ${nl(v.klein)}`:`${nl(v.klein)} : ${nl(v.e[2])} = ${nl(v.groot)}`,v.naarKlein?v.klein:v.groot)],
  fouten:v=>v.naarKlein?[[rondaf(v.klein/10,3),'Kijk nog eens hoeveel '+v.e[1]+' in 1 '+v.e[0]+' gaat.'],[rondaf(v.klein*10,3),'Kijk nog eens hoeveel '+v.e[1]+' in 1 '+v.e[0]+' gaat.'],[rondaf(v.groot/v.e[2],5),'Naar een kleinere eenheid wordt het getal groter.']]:[[rondaf(v.klein*v.e[2],3),'Naar een grotere eenheid wordt het getal kleiner.'],[rondaf(v.groot*10,3),'Kijk nog eens hoeveel '+v.e[1]+' in 1 '+v.e[0]+' gaat.'],[rondaf(v.groot/10,4),'Kijk nog eens hoeveel '+v.e[1]+' in 1 '+v.e[0]+' gaat.']],
  anders:v=>`Schrijf het getal in een tabelletje met de eenheden als kolommen en schuif de komma één plek per stap op het trappetje.`,
  koppel:(v,r)=>({vraag:'Koppel de hoeveelheden die even groot zijn.',paren:r.shuffle([['0,5 l','500 ml'],['1,5 kg','1500 g'],['2,5 m','250 cm'],['3 dl','300 ml'],['0,25 km','250 m'],['75 cl','0,75 l'],['40 mm','4 cm']]).slice(0,4)})
});
L({id:'M2.lvorm',niv:6,dom:'M',sub:'oppervlak',naam:'Oppervlakte van een samengestelde figuur',
  uitleg:'Bij een samengestelde figuur: maak er een grote rechthoek van en haal het stuk eraf dat ontbreekt. Of splits hem in twee rechthoeken.',
  gen(r){ const B=r.int(8,16),H=r.int(6,12),bw=r.int(2,B-4),bh=r.int(2,H-3); return {B,H,bw,bh,c:r.pick(['Een kamer','Een tuin','Een klaslokaal','Een terras'])} },
  vraag:v=>`${v.c} heeft de vorm hieronder (maten in meter). Hoe groot is de oppervlakte?`,
  fig:v=>FIG.lvorm(v.B,v.H,v.bw,v.bh,{B:v.B+' m',H:v.H+' m',top:(v.B-v.bw)+' m',r:(v.H-v.bh)+' m'}),
  antw:v=>v.B*v.H-v.bw*v.bh, eenheid:m2, eenheden:['m',m2,m3],
  stappen:v=>[st(`Grote rechthoek: ${v.B} × ${v.H} = ${v.B*v.H} m²`,v.B*v.H),st(`Stuk dat ontbreekt: ${v.bw} × ${v.bh} = ${v.bw*v.bh} m²`,v.bw*v.bh),st(`Oppervlakte: ${v.B*v.H} − ${v.bw*v.bh} = ${v.B*v.H-v.bw*v.bh} m²`,v.B*v.H-v.bw*v.bh)],
  fouten:v=>[[v.B*v.H,'Je vergat het stuk dat ontbreekt eraf te halen.'],[v.B*v.H+v.bw*v.bh,'Het ontbrekende stuk moet eraf, niet erbij.'],[2*(v.B+v.H),'Dat is de omtrek van de grote rechthoek.']],
  anders:v=>`Je kunt hem ook splitsen: een strook van ${v.B} × ${v.H-v.bh} = ${v.B*(v.H-v.bh)} m² en een stuk van ${v.B-v.bw} × ${v.bh} = ${(v.B-v.bw)*v.bh} m². Samen ${v.B*v.H-v.bw*v.bh} m².`,
  volgorde:true
});
L({id:'M2.inhoud',niv:6,dom:'M',sub:'inhoud',naam:'Inhoud van een balk in liters',
  uitleg:'Inhoud van een balk = lengte × breedte × hoogte. In cm krijg je cm³. 1 liter = 1 dm³ = 1000 cm³.',
  gen(r){ const l=r.int(3,10)*10,b=r.int(2,6)*10,h=r.int(2,6)*10; return {l,b,h,c:r.pick(['Een aquarium','Een plantenbak','Een koelbox','Een opbergbak'])} },
  vraag:v=>`${v.c} is ${v.l} cm lang, ${v.b} cm breed en ${v.h} cm hoog. Hoeveel liter past erin?`,
  fig:v=>FIG.doos(v.l,v.b,v.h,v.l+' cm',v.b+' cm',v.h+' cm'),
  antw:v=>v.l*v.b*v.h/1000, eenheid:'liter',
  stappen:v=>[st(`${v.l} × ${v.b} × ${v.h} = ${nl(v.l*v.b*v.h)} cm³`,v.l*v.b*v.h),st(`1 liter = 1000 cm³`,1000),st(`${nl(v.l*v.b*v.h)} : 1000 = ${nl(v.l*v.b*v.h/1000)} liter`,v.l*v.b*v.h/1000)],
  fouten:v=>[[v.l*v.b*v.h,'Dat zijn cm³. Een liter is 1000 cm³.'],[v.l*v.b*v.h/100,'Een liter is 1000 cm³, niet 100.'],[v.l+v.b+v.h,'Bij inhoud vermenigvuldig je lengte, breedte en hoogte.']],
  anders:v=>`Reken in dm, want 1 dm³ = 1 liter: ${v.l/10} dm × ${v.b/10} dm × ${v.h/10} dm = ${v.l*v.b*v.h/1000} dm³ = ${v.l*v.b*v.h/1000} liter.`
});
L({id:'M2.uurloon',niv:6,dom:'M',sub:'tijd',naam:'Rekenen met tijd en geld',
  uitleg:'Een kwartier is 0,25 uur, een half uur 0,5 uur en drie kwartier 0,75 uur. 2 uur en 15 minuten is dus 2,25 uur, niet 2,15.',
  gen(r){ const p=r.pick([450,500,550,600,650,700,750,800]); const u=r.int(1,5),m=r.pick([15,30,45]); return {p,u,m,c:r.pick(['met oppassen','met je bijbaantje in de supermarkt','met het uitlaten van honden','met bijles geven'])} },
  vraag:v=>`Je verdient ${eur(c2e(v.p))} per uur ${v.c}. Je werkt ${v.u} uur en ${v.m} minuten. Hoeveel verdien je?`,
  antw:v=>c2e(v.p*(v.u+v.m/60)), eenheid:'€',
  stappen:v=>[st(`${v.m} minuten = ${nl(v.m/60)} uur`,v.m/60),st(`${v.u} uur en ${v.m} minuten = ${nl(v.u+v.m/60)} uur`,v.u+v.m/60),st(`${nl(v.u+v.m/60)} × ${eur(c2e(v.p))} = ${eur(c2e(v.p*(v.u+v.m/60)))}`,c2e(v.p*(v.u+v.m/60)))],
  fouten:v=>[[c2e(v.p*(v.u+v.m/100)),`${v.u} uur en ${v.m} minuten is niet ${v.u},${v.m} uur. Een uur heeft 60 minuten.`],[c2e(v.p*v.u),'Je vergat de minuten.'],[c2e(v.p*(v.u+1)),'Je rekende een heel uur extra.']],
  anders:v=>`Reken in stukjes: ${v.u} uur × ${eur(c2e(v.p))} = ${eur(c2e(v.p*v.u))}. ${v.m} minuten is ${v.m/15} kwartier, en een kwartier is ${eur(c2e(v.p/4))}. Samen ${eur(c2e(v.p*(v.u+v.m/60)))}.`,
  sab:v=>({intro:`Je verdient ${eur(c2e(v.p))} per uur en werkt ${v.u} uur en ${v.m} minuten. Mila rekent uit wat je verdient.`,
    stappen:[`Het uurloon is ${eur(c2e(v.p))}.`,`${v.u} uur en ${v.m} minuten is ${v.u},${v.m} uur.`,`${v.u},${v.m} × ${nl(c2e(v.p))} = ${nl(c2e(v.p*(v.u+v.m/100)))}`,`Antwoord: ${eur(c2e(v.p*(v.u+v.m/100)))}.`],
    fout:1,juist:c2e(v.p*(v.u+v.m/60)),eenheid:'€',vraag:'Wat verdien je echt?',uitleg:`Minuten zijn geen honderdsten van een uur. ${v.m} minuten is ${nl(v.m/60)} uur, dus ${nl(v.u+v.m/60)} uur.`,
    goed:[`${v.m} min = ${nl(v.m/60)} uur`,`${nl(v.u+v.m/60)} × ${eur(c2e(v.p))} = ${eur(c2e(v.p*(v.u+v.m/60)))}`]})
});
// ---------- Verbanden ----------
L({id:'B2.lijngrafiek',niv:6,dom:'B',sub:'grafieken',naam:'Lijngrafiek aflezen',
  uitleg:'Zoek op de horizontale as het tijdstip, ga recht omhoog naar de lijn en lees links de waarde af. Let op hoeveel één hokje is.',
  gen(r){ const t=[6,8,10,12,14,16,18,20]; let y=r.int(4,10); const w=t.map(()=>{ y+=r.int(-1,4); return Math.max(0,y)}); const wat=r.pick(['af','verschil']); const i=r.int(1,6); return {t,w,wat,i} },
  vraag:v=>v.wat==='af'?`De grafiek laat de temperatuur op een zomerdag zien. Hoe warm was het om ${v.t[v.i]}:00 uur?`:`De grafiek laat de temperatuur op een zomerdag zien. Hoeveel graden scheelt het tussen de hoogste en de laagste temperatuur?`,
  fig:v=>FIG.grafiek([{punten:v.t.map((x,k)=>[x,v.w[k]])}],{xmin:6,xmax:20,xs:2,ymax:Math.ceil((Math.max(...v.w)+2)/5)*5,ys:Math.max(...v.w)>20?5:2,xl:'tijd (uur)',yl:'temperatuur (°C)',xlab:x=>x+':00'}),
  antw:v=>v.wat==='af'?v.w[v.i]:Math.max(...v.w)-Math.min(...v.w), eenheid:'°C',
  stappen:v=>v.wat==='af'?[st(`Zoek ${v.t[v.i]}:00 op de horizontale as.`),st(`Recht omhoog naar de lijn, dan naar links: ${v.w[v.i]} °C`,v.w[v.i])]:[st(`Hoogste punt: ${Math.max(...v.w)} °C`,Math.max(...v.w)),st(`Laagste punt: ${Math.min(...v.w)} °C`,Math.min(...v.w)),st(`Verschil: ${Math.max(...v.w)-Math.min(...v.w)} °C`,Math.max(...v.w)-Math.min(...v.w))],
  fouten:v=>v.wat==='af'?[[v.w[v.i+1],'Je las af bij het volgende tijdstip.'],[v.w[v.i-1],'Je las af bij het vorige tijdstip.'],[v.t[v.i],'Dat is de tijd, niet de temperatuur.']]:[[Math.max(...v.w),'Dat is de hoogste temperatuur, niet het verschil.'],[Math.max(...v.w)+Math.min(...v.w),'Het verschil krijg je door af te trekken.'],[v.w[v.w.length-1]-v.w[0],'Je nam het eerste en laatste punt. Zoek het hoogste en laagste punt.']],
  anders:v=>`Leg je vinger op de horizontale as, ga recht omhoog tot je de lijn raakt, en dan horizontaal naar links. Tel de hokjes als het getal er niet precies staat.`
});
L({id:'B2.gemiddelde',niv:6,dom:'B',sub:'statistiek',naam:'Gemiddelde berekenen',
  uitleg:'Gemiddelde = alle waarden bij elkaar opgeteld, gedeeld door het aantal waarden.',
  gen(r){ const n=r.int(4,6); let w; do{ w=Array.from({length:n},()=>r.int(8,30)) }while(w.reduce((a,b)=>a+b,0)%n!==0); return {n,w,nm:r.naam(),c:r.pick([['punten per wedstrijd','punten'],['minuten per dag gamen','minuten'],['doelpunten per seizoen','doelpunten'],['volgers erbij per dag','volgers']])} },
  vraag:v=>`${v.nm} houdt het aantal ${v.c[0]} bij: ${v.w.join(', ')}. Wat is het gemiddelde?`,
  antw:v=>v.w.reduce((a,b)=>a+b,0)/v.n,
  stappen:v=>[st(`Optellen: ${v.w.join(' + ')} = ${v.w.reduce((a,b)=>a+b,0)}`,v.w.reduce((a,b)=>a+b,0)),st(`Aantal waarden: ${v.n}`,v.n),st(`${v.w.reduce((a,b)=>a+b,0)} : ${v.n} = ${v.w.reduce((a,b)=>a+b,0)/v.n}`,v.w.reduce((a,b)=>a+b,0)/v.n)],
  fouten:v=>{ const s=v.w.reduce((a,b)=>a+b,0),z=[...v.w].sort((a,b)=>a-b); return [[s,'Je hebt alleen opgeteld. Deel nog door het aantal waarden.'],[rondaf(s/(v.n-1),2),'Tel het aantal waarden goed: het zijn er '+v.n+'.'],[(z[0]+z[z.length-1])/2,'Je nam het midden tussen de kleinste en grootste. Het gemiddelde gebruikt álle waarden.']] },
  anders:v=>{ const g=v.w.reduce((a,b)=>a+b,0)/v.n; return `Stel je voor dat je alles eerlijk verdeelt: wat de hoge waarden te veel hebben, geef je aan de lage. Dan heeft iedereen ${g}. Controle: ${v.w.map(x=>(x-g>=0?'+':'')+(x-g)).join(' ')} = 0.` },
  v3:v=>{ const s=v.w.reduce((a,b)=>a+b,0); return {vraag:`${v.nm} had deze aantallen ${v.c[0]}: ${v.w.join(', ')}. Leg uit hoe je het gemiddelde berekent.`,
    goed:`Alles optellen geeft ${s}. Er zijn ${v.n} waarden, dus ${s} : ${v.n} = ${s/v.n}.`,
    bijna:`Ik tel ze op: ${s}. Dat is het gemiddelde.`,
    fout:`Ik neem de middelste waarde uit het rijtje: ${v.w[Math.floor(v.n/2)]}.`,
    kijkwijzer:['Zijn alle waarden opgeteld?','Is er gedeeld door het aantal waarden?','Is het antwoord een getal tussen de kleinste en de grootste waarde?']} }
});
L({id:'B2.woordformule',niv:6,dom:'B',sub:'formules',naam:'Rekenen met een woordformule',
  uitleg:'Vul de getallen in op de plek van de woorden. Doe eerst keer, dan plus.',
  gen(r){ const a=r.pick([2,3,4,5,7.5,10]),b=r.pick([1.5,2,2.5,3,4,5]),h=r.int(2,8); return {a,b,h,c:r.pick([['fietsverhuur','uur'],['bowlingbaan','spelletje'],['kanoverhuur','uur'],['schaatsbaan met huurschaatsen','uur']])} },
  vraag:v=>`Bij een ${v.c[0]} geldt: <b>kosten = ${nl(v.a)} + ${nl(v.b)} × aantal ${v.c[1]}${v.c[1]==='uur'?'':'s'}</b> (in euro). Wat kost het voor ${v.h} ${v.c[1]}${v.c[1]==='uur'||v.h===1?'':'s'}?`,
  antw:v=>rondaf(v.a+v.b*v.h,2), eenheid:'€',
  stappen:v=>[st(`kosten = ${nl(v.a)} + ${nl(v.b)} × ${v.h}`),st(`${nl(v.b)} × ${v.h} = ${nl(v.b*v.h)}`,rondaf(v.b*v.h,2)),st(`${nl(v.a)} + ${nl(v.b*v.h)} = ${nl(v.a+v.b*v.h)}`,rondaf(v.a+v.b*v.h,2))],
  fouten:v=>[[rondaf((v.a+v.b)*v.h,2),'Eerst keer, dan plus. Het vaste bedrag betaal je maar één keer.'],[rondaf(v.b*v.h,2),'Je vergat het vaste bedrag.'],[rondaf(v.a*v.h+v.b,2),'Je hebt de getallen omgewisseld.']],
  anders:v=>({tekst:'Maak een tabel: bij 0 betaal je alleen het vaste bedrag, daarna komt er per stuk hetzelfde bij.',tabel:{kop:['Aantal','Kosten (€)'],rijen:[[0,v.a],[1,rondaf(v.a+v.b,2)],[2,rondaf(v.a+2*v.b,2)],[v.h,rondaf(v.a+v.b*v.h,2)]]}}),
  tabel:v=>({kop:['Aantal','Kosten (€)'],rijen:[[0,v.a],[1,rondaf(v.a+v.b,2)],[2,rondaf(v.a+2*v.b,2)],[v.h,rondaf(v.a+v.b*v.h,2)]],leeg:[[1,1],[3,1]]})
});
L({id:'B2.dienstregeling',niv:6,dom:'B',sub:'tabellen',naam:'Dienstregeling lezen',
  uitleg:'In een dienstregeling staat elke rit in een eigen kolom. Lees de tijd bij de halte waar je instapt en de halte waar je uitstapt, en reken het verschil uit.',
  gen(r){ const h=['Station','Centrum','Sporthal','School','Zwembad']; const start=r.int(7,8)*60+r.pick([2,12,22,32]); const d=[0,r.int(4,9),r.int(4,9),r.int(3,8),r.int(4,9)]; const cum=d.map((x,i)=>d.slice(0,i+1).reduce((a,b)=>a+b,0)); const ritten=[0,15,30].map(o=>cum.map(c=>start+o+c)); let a=r.int(0,2),b=r.int(a+2,4); return {h,ritten,a,b,rit:r.int(0,2)} },
  vraag:v=>`Hier zie je de dienstregeling van een buslijn.<div class="vtabel">${vtabelHtml(['Halte','Rit 1','Rit 2','Rit 3'],v.h.map((x,i)=>[x,...v.ritten.map(rt=>tijdStr(rt[i]))]))}</div>Je neemt rit ${v.rit+1} van ${v.h[v.a]} naar ${v.h[v.b]}. Hoeveel minuten zit je in de bus?`,
  antw:v=>v.ritten[v.rit][v.b]-v.ritten[v.rit][v.a], eenheid:'min',
  stappen:v=>[st(`Vertrek ${v.h[v.a]}: ${tijdStr(v.ritten[v.rit][v.a])}`),st(`Aankomst ${v.h[v.b]}: ${tijdStr(v.ritten[v.rit][v.b])}`),st(`Verschil: ${v.ritten[v.rit][v.b]-v.ritten[v.rit][v.a]} minuten`,v.ritten[v.rit][v.b]-v.ritten[v.rit][v.a])],
  fouten:v=>[[v.ritten[v.rit][v.b]-v.ritten[v.rit][0],'Je rekende vanaf de eerste halte. Je stapt in bij '+v.h[v.a]+'.'],[v.ritten[v.rit][v.b-1]-v.ritten[v.rit][v.a],'Je stopte een halte te vroeg.'],[15,'Dat is de tijd tussen twee ritten.']],
  anders:v=>`Zet je vinger in de kolom van rit ${v.rit+1}. Lees de tijd bij ${v.h[v.a]} en bij ${v.h[v.b]}. Spring daarna van de ene naar de andere tijd, net als bij een tijdlijn.`
});

// ===== Niveau 3 · 1S → 2F · ongeveer 1e klas =====
// ---------- Getallen ----------
L({id:'G3.volgorde',niv:7,dom:'G',sub:'bewerkingen',naam:'Volgorde van bewerkingen',negatief:false,
  uitleg:'Eerst wat tussen haakjes staat, dan keer en delen, daarna plus en min. Werk bij gelijke bewerkingen van links naar rechts.',
  gen(r){ const vorm=r.pick(['a+b×c','a−b×c','(a+b)×c','a+b:c','a×b−c×d']); let a=r.int(2,20),b=r.int(2,12),c=r.int(2,9),d=r.int(2,6);
    if(vorm==='a+b:c') b=c*r.int(2,9); if(vorm==='a−b×c') a=b*c+r.int(1,30); if(vorm==='a×b−c×d'&&a*b<=c*d) a=c*d+r.int(1,6); return {vorm,a,b,c,d} },
  vraag:v=>`Reken uit: <b>${v.vorm.replace('a',v.a).replace('b',v.b).replace('c',v.c).replace('d',v.d)}</b>`,
  antw:v=>({'a+b×c':v.a+v.b*v.c,'a−b×c':v.a-v.b*v.c,'(a+b)×c':(v.a+v.b)*v.c,'a+b:c':v.a+v.b/v.c,'a×b−c×d':v.a*v.b-v.c*v.d})[v.vorm],
  stappen:v=>({'a+b×c':[st(`Eerst keer: ${v.b} × ${v.c} = ${v.b*v.c}`,v.b*v.c),st(`Dan plus: ${v.a} + ${v.b*v.c} = ${v.a+v.b*v.c}`,v.a+v.b*v.c)],
    'a−b×c':[st(`Eerst keer: ${v.b} × ${v.c} = ${v.b*v.c}`,v.b*v.c),st(`Dan min: ${v.a} − ${v.b*v.c} = ${v.a-v.b*v.c}`,v.a-v.b*v.c)],
    '(a+b)×c':[st(`Eerst haakjes: ${v.a} + ${v.b} = ${v.a+v.b}`,v.a+v.b),st(`Dan keer: ${v.a+v.b} × ${v.c} = ${(v.a+v.b)*v.c}`,(v.a+v.b)*v.c)],
    'a+b:c':[st(`Eerst delen: ${v.b} : ${v.c} = ${v.b/v.c}`,v.b/v.c),st(`Dan plus: ${v.a} + ${v.b/v.c} = ${v.a+v.b/v.c}`,v.a+v.b/v.c)],
    'a×b−c×d':[st(`${v.a} × ${v.b} = ${v.a*v.b}`,v.a*v.b),st(`${v.c} × ${v.d} = ${v.c*v.d}`,v.c*v.d),st(`${v.a*v.b} − ${v.c*v.d} = ${v.a*v.b-v.c*v.d}`,v.a*v.b-v.c*v.d)]})[v.vorm],
  fouten:v=>({'a+b×c':[[(v.a+v.b)*v.c,'Je rekende van links naar rechts. Keer gaat vóór plus.']],'a−b×c':[[(v.a-v.b)*v.c,'Je rekende van links naar rechts. Keer gaat vóór min.']],'(a+b)×c':[[v.a+v.b*v.c,'Haakjes gaan voor alles: eerst optellen.']],'a+b:c':[[rondaf((v.a+v.b)/v.c,2),'Je rekende van links naar rechts. Delen gaat vóór plus.']],'a×b−c×d':[[(v.a*v.b-v.c)*v.d,'Je rekende van links naar rechts. Doe eerst beide keersommen.']]})[v.vorm].concat([[({'a+b×c':v.a+v.b+v.c,'a−b×c':v.a-v.b-v.c,'(a+b)×c':v.a+v.b+v.c,'a+b:c':v.a+v.b-v.c,'a×b−c×d':v.a+v.b-v.c-v.d})[v.vorm],'Kijk goed welke bewerkingen er staan.']]),
  anders:v=>`Zet in gedachten haakjes om de keer- en deelsommen. Die reken je als eerste uit. Op een rekenmachine met de goede volgorde krijg je hetzelfde antwoord.`,
  sab:v=>{ const A=v.a, B=v.b, C=v.c; const fout=(A+B)*C; return {intro:`Noor rekent <b>${A} + ${B} × ${C}</b> uit.`,stappen:[`Er staat een plus en een keer.`,`${A} + ${B} = ${A+B}`,`${A+B} × ${C} = ${fout}`,`Antwoord: ${fout}`],fout:1,juist:A+B*C,check:fout,eenheid:'',vraag:'Wat is het goede antwoord?',uitleg:'Keer gaat vóór plus. Noor begint met optellen.',goed:[`${B} × ${C} = ${B*C}`,`${A} + ${B*C} = ${A+B*C}`]} }
});
const NOEMERPAREN=[[2,3],[2,4],[3,4],[2,5],[3,6],[4,8],[2,6],[4,6],[3,12],[6,8],[4,12],[5,10]];
L({id:'G3.breukoptellen',niv:7,dom:'G',sub:'breuken',naam:'Breuken optellen en aftrekken',dec:9,tol:.002,
  uitleg:'Maak de breuken eerst gelijknamig: zoek een noemer waar beide noemers in passen. Tel dan alleen de tellers op. De noemer blijft hetzelfde.',
  toon:x=>fr(x),
  gen(r){ let a,b,c,d,op; do{ [b,d]=r.pick(NOEMERPAREN); a=r.int(1,b-1); c=r.int(1,d-1); op=r.ja(.7)||a/b<=c/d?'+':'−'; if(a/b<=c/d) op='+' }while((op==='+'&&a/b+c/d>1)||ggd(a,b)>1||ggd(c,d)>1); return {a,b,c,d,op,ctx:r.pick(['pizza','taart','lasagne','chocoladereep'])} }, // samen nooit meer dan één geheel
  vraag:v=>v.op==='+'?`Je eet ${breuk(v.a,v.b)} van een ${v.ctx} en je vriend eet ${breuk(v.c,v.d)}. Welk deel hebben jullie samen gegeten? Geef je antwoord als breuk, bijvoorbeeld 5/6.`:`Er is nog ${breuk(v.a,v.b)} van een ${v.ctx} over. Jij eet daarvan ${breuk(v.c,v.d)} van de hele ${v.ctx} op. Welk deel is er nu nog over? Geef je antwoord als breuk.`,
  antw:v=>v.op==='+'?v.a/v.b+v.c/v.d:v.a/v.b-v.c/v.d,
  stappen:v=>{ const n=v.b*v.d/ggd(v.b,v.d), x=v.a*n/v.b, y=v.c*n/v.d, z=v.op==='+'?x+y:x-y; return [st(`Gelijke noemer: ${n}`,n),st(`${breuk(v.a,v.b)} = ${breuk(x,n)} en ${breuk(v.c,v.d)} = ${breuk(y,n)}`),st(`${x} ${v.op==='+'?'+':'−'} ${y} = ${z}, dus ${breuk(z,n)}${ggd(z,n)>1?' = '+fr(z/n):''}`,z/n)] },
  fouten:v=>[[v.op==='+'?(v.a+v.c)/(v.b+v.d):Math.abs(v.a-v.c)/Math.abs(v.b-v.d||1),'Je telde de noemers ook op. De noemer zegt hoe groot de stukjes zijn; die verander je niet door op te tellen.'],[v.op==='+'?(v.a+v.c)/(v.b*v.d):Math.abs(v.a-v.c)/(v.b*v.d),'Je maakte de noemer gelijk, maar vergat de tellers mee te veranderen.'],[(v.op==='+'?v.a+v.c:Math.abs(v.a-v.c))/Math.max(v.b,v.d),'Je nam de grootste noemer, maar veranderde de teller van de andere breuk niet mee.']],
  anders:v=>({tekst:`Verdeel alles in stukjes van dezelfde grootte. Dan kun je de stukjes gewoon tellen.`,svg:FIG.strook(Math.round((v.op==='+'?v.a/v.b+v.c/v.d:v.a/v.b-v.c/v.d)*(v.b*v.d/ggd(v.b,v.d))),v.b*v.d/ggd(v.b,v.d),`in stukjes van 1/${v.b*v.d/ggd(v.b,v.d)}`)}),
  waarom:{vraag:'Waarom moet je de breuken eerst gelijknamig maken?',opties:['Je kunt alleen stukjes optellen die even groot zijn.','Omdat de grootste noemer altijd wint.','Omdat je anders een kommagetal krijgt.']}
});
L({id:'G3.kommadelen',niv:7,dom:'G',sub:'komma',naam:'Delen met geld: prijs per stuk',verwar:['V3.prijsvgl'],
  uitleg:'Bij delen met geld kun je het bedrag in centen zetten, delen, en dan terug naar euro\'s. Schat eerst: past het antwoord?',
  gen(r){ const c=r.int(0,2); const p=[r.int(8,24),r.int(90,240),r.int(20,60)][c]*5, n=[r.pick([4,6,8,12]),r.pick([3,4,5,6]),r.pick([3,4,5,6])][c]; return {p,n,tot:p*n,c} },
  vraag:v=>[`Een multipack van ${v.n} blikjes frisdrank kost ${eur(c2e(v.tot))}. Wat kost één blikje?`,`${v.n} vrienden betalen samen ${eur(c2e(v.tot))} voor pizza's. Hoeveel betaalt ieder?`,`Een pak met ${v.n} paar sportsokken kost ${eur(c2e(v.tot))}. Wat kost één paar?`][v.c],
  antw:v=>c2e(v.p), eenheid:'€',
  stappen:v=>[st(`${eur(c2e(v.tot))} = ${v.tot} cent`,v.tot),st(`${v.tot} : ${v.n} = ${v.p} cent`,v.p),st(`${v.p} cent = ${eur(c2e(v.p))}`,c2e(v.p))],
  fouten:v=>[[c2e(v.p)*10,'De komma staat verkeerd. Schat: '+eur(c2e(v.tot))+' verdelen over '+v.n+' is ongeveer '+eur(Math.round(v.tot/100/v.n))+' per stuk.'],[rondaf(c2e(v.tot)*v.n,2),'Je vermenigvuldigde. Eén deel is goedkoper dan het geheel: je moet delen.'],[rondaf(c2e(v.tot)-v.n,2),'Je trok het aantal af. Je moet delen.']],
  anders:v=>({tekst:'Gebruik een verhoudingstabel.',tabel:{kop:['Aantal','Prijs (€)'],rijen:[[v.n,c2e(v.tot)],[1,c2e(v.p)]]}})
});
L({id:'G3.negatief',niv:7,dom:'G',sub:'negatief',naam:'Negatieve getallen in de praktijk',negatief:true,
  uitleg:'Gebruik een getallenlijn (of een thermometer). Onder nul tel je naar links. Het verschil tussen −4 en 7 is 4 + 7 = 11.',
  gen(r){ const type=r.pick(['verschil','daling']); const laag=-r.int(2,12),hoog=r.int(2,15),start=r.int(1,8),d=r.int(start+2,start+12); return {type,laag,hoog,start,d,plek:r.pick(['in Oostenrijk op wintersport','in de Alpen','in Lapland','in Noorwegen'])} },
  vraag:v=>v.type==='verschil'?`Je bent ${v.plek}. 's Nachts is het ${nl(v.laag)} °C en overdag ${v.hoog} °C. Hoeveel graden is het verschil?`:`Je bent ${v.plek}. 's Middags is het ${v.start} °C. 's Nachts daalt de temperatuur ${v.d} graden. Hoe koud is het dan?`,
  antw:v=>v.type==='verschil'?v.hoog-v.laag:v.start-v.d, eenheid:'°C',
  stappen:v=>v.type==='verschil'?[st(`Van ${nl(v.laag)} naar 0: ${-v.laag} graden`,-v.laag),st(`Van 0 naar ${v.hoog}: ${v.hoog} graden`,v.hoog),st(`Samen: ${-v.laag} + ${v.hoog} = ${v.hoog-v.laag}`,v.hoog-v.laag)]:[st(`Van ${v.start} naar 0: ${v.start} graden omlaag`,v.start),st(`Nog ${v.d-v.start} graden omlaag onder nul`,v.d-v.start),st(`Temperatuur: ${nl(v.start-v.d)} °C`,v.start-v.d)],
  fouten:v=>v.type==='verschil'?[[v.hoog+v.laag,'Je trok de getallen zonder minteken van elkaar af. Onder nul tellen de graden óók mee.'],[v.hoog,'Je bent de graden onder nul vergeten.']]:[[v.d-v.start,'Het is onder nul: vergeet het minteken niet.'],[v.start+v.d,'De temperatuur daalt: je moet aftrekken.']],
  anders:v=>({tekst:'Kijk op de getallenlijn hoeveel stappen je zet.',svg:v.type==='verschil'?FIG.lijn(v.laag-1,v.hoog+1,1,[{x:v.laag,label:nl(v.laag)},{x:0,label:'0',k:'b'},{x:v.hoog,label:String(v.hoog)}],2):FIG.lijn(v.start-v.d-1,v.start+1,1,[{x:v.start,label:String(v.start)},{x:0,label:'0',k:'b'},{x:v.start-v.d,label:nl(v.start-v.d)}],2)})
});
// ---------- Verhoudingen ----------
L({id:'V3.korting',niv:7,dom:'V',sub:'procent',naam:'Nieuwe prijs na korting',verwar:['V3.hoeveelprocent','V4.terugrekenen'],
  uitleg:'Korting haal je van 100% af. Wat overblijft is het deel dat je betaalt. 25% korting: je betaalt 75%, dus 0,75 × de prijs.',
  gen(r){ let p,k; do{ [,p]=[0,r.pick([40,45,60,80,90,120,140,150,200,250])]; k=r.pick([10,15,20,25,30,35,40]) }while((p*k)%100!==0&&(p*k)%50!==0); return {p,k,d:r.pick(['koptelefoon','festivalticket','paar sneakers','skateboard','spijkerbroek','game','wintercoat'])} },
  vraag:v=>`Een ${v.d} kost ${eur(v.p)}. Op Black Friday krijg je ${v.k}% korting. Wat betaal je?`,
  antw:v=>rondaf(v.p*(100-v.k)/100,2), eenheid:'€',
  stappen:v=>[st(`Je betaalt 100% − ${v.k}% = ${100-v.k}%`,100-v.k),st(`${100-v.k}% = ${nl((100-v.k)/100)}`,(100-v.k)/100),st(`${nl((100-v.k)/100)} × ${v.p} = ${eur(v.p*(100-v.k)/100)}`,rondaf(v.p*(100-v.k)/100,2))],
  fouten:v=>[[rondaf(v.p*v.k/100,2),'Dat is de korting: wat je bespaart. De vraag is wat je betaalt.'],[v.p-v.k,`Je trok € ${v.k} af. ${v.k}% is niet hetzelfde als € ${v.k}.`],[rondaf(v.p*(100+v.k)/100,2),'Bij korting wordt de prijs lager, niet hoger.']],
  anders:v=>({tekst:`Teken de prijs als een balk van 100%. Knip er ${v.k}% af. Wat overblijft is ${100-v.k}%: dat betaal je.`,svg:FIG.balk([{w:100-v.k,label:`jij betaalt ${100-v.k}%`,k:'a'},{w:v.k,label:`${v.k}%`,k:'zacht'}],`100% = ${eur(v.p)}`)}),
  waarom:{vraag:'Waarom reken je eerst 100% − korting uit?',opties:['Dan weet je welk deel van de prijs je nog betaalt.','Omdat je bij procenten altijd van 100 aftrekt.','Omdat de korting altijd 100% is.']},
  sab:v=>({intro:`Een ${v.d} kost ${eur(v.p)} en je krijgt ${v.k}% korting. Sem rekent de nieuwe prijs uit.`,stappen:[`De korting is ${v.k}%.`,`Ik haal de korting van de prijs af: ${v.p} − ${v.k} = ${v.p-v.k}.`,`De nieuwe prijs is ${eur(v.p-v.k)}.`],fout:1,juist:rondaf(v.p*(100-v.k)/100,2),check:v.p-v.k,eenheid:'€',vraag:'Wat is de nieuwe prijs echt?',uitleg:`${v.k}% is een deel van de prijs, geen bedrag in euro. ${v.k}% van ${eur(v.p)} is ${eur(v.p*v.k/100)}.`,goed:[`${v.k}% van ${v.p} = ${nl(v.p*v.k/100)}`,`${v.p} − ${nl(v.p*v.k/100)} = ${eur(v.p*(100-v.k)/100)}`]})
});
L({id:'V3.hoeveelprocent',niv:7,dom:'V',sub:'procent',naam:'Hoeveel procent is het?',verwar:['V3.korting'],
  uitleg:'Deel het deel door het geheel en doe keer 100. 18 van de 24 = 18 : 24 = 0,75 = 75%.',
  gen(r){ let y,x; do{ y=r.pick([20,25,40,50,60,80,120,200,250,400]); x=r.int(1,y-1) }while((x*100)%y!==0&&(x*200)%y!==0); return {x,y,c:r.pick([['Je had','van de','vragen van de toets goed.'],['Van de','leerlingen in jaar 1 hebben er','een telefoon met een gebarsten scherm.'],['Een voetballer scoorde','keer uit','penalty\'s.']]),wissel:false} },
  vraag:v=>v.c[0]==='Van de'?`${v.c[0]} ${v.y} ${v.c[1]} ${v.x} ${v.c[2]} Hoeveel procent is dat?`:`${v.c[0]} ${v.x} ${v.c[1]} ${v.y} ${v.c[2]} Hoeveel procent is dat?`,
  antw:v=>rondaf(100*v.x/v.y,2), eenheid:'%',
  stappen:v=>[st(`Deel : geheel = ${v.x} : ${v.y} = ${nl(v.x/v.y)}`,rondaf(v.x/v.y,4)),st(`${nl(v.x/v.y)} × 100 = ${nl(100*v.x/v.y)}%`,rondaf(100*v.x/v.y,2))],
  fouten:v=>[[rondaf(v.x/v.y,4),'Dat is een kommagetal. Doe nog keer 100 voor procent.'],[rondaf(100*v.y/v.x,2),'Je deelde het geheel door het deel. Het is deel : geheel.'],[rondaf(100*(v.y-v.x)/v.y,2),'Dat is het andere deel.']],
  anders:v=>({tekst:'Maak een verhoudingstabel met 100 erin.',tabel:{kop:['Aantal','Procent'],rijen:[[v.y,100],[1,rondaf(100/v.y,4)],[v.x,rondaf(100*v.x/v.y,2)]]}}),
  tabel:v=>({kop:['Aantal','Procent'],rijen:[[v.y,100],[v.x,rondaf(100*v.x/v.y,2)]],leeg:[[1,1]]})
});
L({id:'V3.schaal',niv:7,dom:'V',sub:'schaal',naam:'De schaal van een kaart bepalen',
  uitleg:'Schaal = kaart : werkelijkheid, allebei in centimeters. Maak de kaartafstand 1 cm, dan staat er 1 : …',
  gen(r){ const s=r.pick([5000,10000,20000,25000,50000,100000]); const cm=r.pick([2,3,4,5,6,8,10,12]); return {s,cm,km:cm*s/100000} },
  vraag:v=>`Een fietspad is in het echt ${nl(v.km)} km lang. Op de kaart is het ${v.cm} cm. Wat is de schaal? Vul in: 1 : …`,
  antw:v=>v.s,
  stappen:v=>[st(`${nl(v.km)} km = ${nl(v.km*100000)} cm`,v.km*100000),st(`${v.cm} cm op de kaart is ${nl(v.km*100000)} cm echt`),st(`1 cm is ${nl(v.km*100000)} : ${v.cm} = ${nl(v.s)} cm, dus 1 : ${nl(v.s)}`,v.s)],
  fouten:v=>[[v.s/100,'Je rekende de echte afstand in meters. Kaart en werkelijkheid moeten allebei in cm.'],[v.s*v.cm*v.cm/v.cm,'Je deelde niet door de kaartafstand.'],[v.s/1000,'Van km naar cm is keer 100 000.']],
  anders:v=>({tekst:'Zet het in een tabel en maak de kaartafstand 1 cm.',tabel:{kop:['Kaart (cm)','Echt (cm)'],rijen:[[v.cm,v.km*100000],[1,v.s]]}})
});
L({id:'V3.snelheid',niv:7,dom:'V',sub:'schaal',naam:'Gemiddelde snelheid in km per uur',verwar:['V3.schaal'],
  uitleg:'Snelheid in km/u = hoeveel km je in 1 uur aflegt. Reken met een verhoudingstabel van je minuten naar 60 minuten.',
  gen(r){ const [c,lo,hi]=r.pick([['Je fietst naar de sportclub:',12,25],['Je skeelert een rondje:',10,20],['Je loopt een stuk van de wandeltocht:',4,6],['Je fietst naar je oma:',12,25]]); let km,min; do{ min=r.pick([10,12,15,20,30,40,45,50,90]); km=r.int(1,30) }while((km*60)%min!==0||km*60/min>hi||km*60/min<lo); return {km,min,c} }, // realistische snelheid per vervoermiddel
  vraag:v=>`${v.c} ${v.km} km in ${v.min} minuten. Wat is je gemiddelde snelheid in km/u?`,
  antw:v=>v.km*60/v.min, eenheid:'km/u',
  stappen:v=>[st(`${v.min} minuten → ${v.km} km`),st(`60 minuten is ${nl(60/v.min)} keer zo lang`,rondaf(60/v.min,4)),st(`${v.km} × ${nl(60/v.min)} = ${nl(v.km*60/v.min)} km/u`,v.km*60/v.min)],
  tabel:v=>({kop:['Minuten','Kilometer'],rijen:[[v.min,v.km],[60,v.km*60/v.min]],leeg:[[1,1]]}),
  fouten:v=>[[rondaf(v.km/v.min,2),'Dat is het aantal km per minuut. Voor km/u reken je naar 60 minuten.'],[rondaf(v.km*v.min/60,2),'Je deelde in plaats van vermenigvuldigd. In een heel uur kom je verder.'],[v.km,'Dat is de afstand in '+v.min+' minuten, niet in een uur.']],
  anders:v=>({tekst:'Verhoudingstabel: minuten boven, kilometers onder.',tabel:{kop:['Minuten','Kilometer'],rijen:[[v.min,v.km],[60,v.km*60/v.min]]}})
});
L({id:'V3.prijsvgl',niv:7,dom:'V',sub:'vtabel',naam:'Welke aanbieding is het voordeligst?',verwar:['G3.kommadelen'],
  uitleg:'Vergelijk prijzen door ze om te rekenen naar dezelfde hoeveelheid, bijvoorbeeld de prijs per stuk of per 100 gram.',
  gen(r){ let a,b,pa,pb; do{ a=r.pick([4,6,8,10,12]); b=r.pick([6,12,15,20,24]); pa=a*r.int(30,90)*1; pb=b*r.int(30,90) }while(a===b||pa/a===pb/b||Math.abs(pa/a-pb/b)<4); return {a,b,pa,pb,w:r.pick(['blikjes frisdrank','pakjes drinken','eierkoeken','energierepen'])} },
  vraag:v=>`Welke aanbieding is het voordeligst?<br>A: ${v.a} ${v.w} voor ${eur(c2e(v.pa))}<br>B: ${v.b} ${v.w} voor ${eur(c2e(v.pb))}`,
  opties:v=>{ const A=v.pa/v.a<v.pb/v.b; return [['A',A,A?'':`Bij A kost één stuk ${eur(c2e(v.pa/v.a))}, bij B ${eur(c2e(v.pb/v.b))}.`],['B',!A,!A?'':`Bij A kost één stuk ${eur(c2e(v.pa/v.a))}, bij B ${eur(c2e(v.pb/v.b))}.`],['Ze zijn even duur',false,'Reken de prijs per stuk uit: die is niet gelijk.']] },
  stappen:v=>[st(`A: ${eur(c2e(v.pa))} : ${v.a} = ${eur(c2e(v.pa/v.a))} per stuk`,c2e(v.pa/v.a)),st(`B: ${eur(c2e(v.pb))} : ${v.b} = ${eur(c2e(v.pb/v.b))} per stuk`,c2e(v.pb/v.b)),st(`${v.pa/v.a<v.pb/v.b?'A':'B'} is het voordeligst.`)],
  anders:v=>({tekst:'Zet beide aanbiedingen in een tabel en reken terug naar 1 stuk.',tabel:{kop:['','Aantal','Prijs (€)','Per stuk (€)'],rijen:[['A',v.a,c2e(v.pa),c2e(v.pa/v.a)],['B',v.b,c2e(v.pb),c2e(v.pb/v.b)]]}}),
  waarom:{vraag:'Waarom reken je terug naar de prijs per stuk?',opties:['Dan vergelijk je dezelfde hoeveelheid.','Omdat het kleinste pak altijd het voordeligst is.','Omdat je dan minder hoeft te betalen.']},
  v3:v=>{ const A=v.pa/v.a<v.pb/v.b; return {vraag:`A: ${v.a} ${v.w} voor ${eur(c2e(v.pa))}. B: ${v.b} ${v.w} voor ${eur(c2e(v.pb))}. Leg uit welke aanbieding voordeliger is.`,
    goed:`Per stuk: A kost ${eur(c2e(v.pa/v.a))}, B kost ${eur(c2e(v.pb/v.b))}. Dus ${A?'A':'B'} is voordeliger.`,
    bijna:`${A?'A':'B'} is voordeliger, want die is per stuk goedkoper.`,
    fout:`${v.pa<v.pb?'A':'B'} is voordeliger, want die kost in totaal minder geld.`,
    kijkwijzer:['Is er vergeleken bij dezelfde hoeveelheid (per stuk)?','Staan de berekeningen erbij?','Is er een duidelijke conclusie?']} }
});
// ---------- Meten en meetkunde ----------
const OPPE=[['m²','dm²',100],['dm²','cm²',100],['m²','cm²',10000],['cm²','mm²',100]];
L({id:'M3.oppeenheden',niv:7,dom:'M',sub:'eenheden',naam:'Oppervlakte-eenheden omrekenen',dec:4,
  uitleg:'1 m = 10 dm, maar 1 m² = 10 × 10 = 100 dm². Bij oppervlakte is elke stap op het trappetje keer 100.',
  gen(r){ const e=r.pick(OPPE); const naarKlein=r.ja(); const [c,gs]={'m²':[r.pick(['Een poster','Een tafelblad','Een raam']),[0.5,1.2,2,2.5,0.25,1.5]],'dm²':['Een vloertegel',[2.5,4,6.25,9]],'cm²':['Een postzegel',[4,6,4.5,7.5]]}[e[0]]; const g=r.pick(gs); return {e,naarKlein,g,c,k:rondaf(g*e[2],4)} }, // grootte past bij het voorwerp
  vraag:v=>v.naarKlein?`${v.c} is ${nl(v.g)} ${v.e[0]}. Hoeveel ${v.e[1]} is dat?`:`${v.c} is ${nl(v.k)} ${v.e[1]}. Hoeveel ${v.e[0]} is dat?`,
  antw:v=>v.naarKlein?v.k:v.g, eenheid:v=>v.naarKlein?v.e[1]:v.e[0],
  stappen:v=>[st(`1 ${v.e[0]} = ${nl(v.e[2])} ${v.e[1]}`,v.e[2]),st(v.naarKlein?`${nl(v.g)} × ${nl(v.e[2])} = ${nl(v.k)}`:`${nl(v.k)} : ${nl(v.e[2])} = ${nl(v.g)}`,v.naarKlein?v.k:v.g)],
  fouten:v=>{ const f=Math.sqrt(v.e[2]); return v.naarKlein?[[rondaf(v.g*f,4),`Bij lengte is het keer ${f}, maar bij oppervlakte keer ${f} × ${f} = ${v.e[2]}.`],[rondaf(v.g/v.e[2],6),'Naar een kleinere eenheid wordt het getal groter.']]:[[rondaf(v.k/f,4),`Bij oppervlakte deel je door ${v.e[2]}, niet door ${f}.`],[rondaf(v.k*v.e[2],4),'Naar een grotere eenheid wordt het getal kleiner.']] },
  anders:v=>({tekst:`Teken een vierkant van 1 ${v.e[0].replace('²','')} bij 1 ${v.e[0].replace('²','')}. Langs elke kant passen ${Math.sqrt(v.e[2])} ${v.e[1].replace('²','')}. Er passen dus ${Math.sqrt(v.e[2])} × ${Math.sqrt(v.e[2])} = ${v.e[2]} vierkantjes in.`,svg:FIG.strook(10,10,'1 rij van 10 vakjes; er zijn 10 rijen → 100 vakjes')})
});
L({id:'M3.driehoek',niv:7,dom:'M',sub:'oppervlak',naam:'Oppervlakte van een driehoek',dec:1,
  uitleg:'Een driehoek is de helft van een rechthoek. Oppervlakte = basis × hoogte : 2.',
  gen(r){ return {a:r.int(3,16),b:r.int(3,12),c:r.pick(['Een zeil van een zeilboot','Een vlag','Een stuk tuin','Een dakkapel'])} },
  vraag:v=>`${v.c} heeft de vorm van een rechthoekige driehoek met zijden van ${v.a} m en ${v.b} m langs de rechte hoek. Hoe groot is de oppervlakte?`,
  fig:v=>FIG.driehoek(v.a,v.b,v.a+' m',v.b+' m',''),
  antw:v=>v.a*v.b/2, eenheid:m2, eenheden:['m',m2,m3],
  stappen:v=>[st(`Rechthoek eromheen: ${v.a} × ${v.b} = ${v.a*v.b} m²`,v.a*v.b),st(`Driehoek is de helft: ${v.a*v.b} : 2 = ${nl(v.a*v.b/2)} m²`,v.a*v.b/2)],
  fouten:v=>[[v.a*v.b,'Dat is de rechthoek. Een driehoek is daar de helft van.'],[v.a+v.b,'Bij oppervlakte vermenigvuldig je.'],[rondaf((v.a+v.b)/2,1),'Basis × hoogte, en dan pas delen door 2.']],
  anders:v=>`Leg twee van deze driehoeken tegen elkaar: samen vormen ze een rechthoek van ${v.a} bij ${v.b}. Eén driehoek is dus de helft.`
});
L({id:'M3.liters',niv:7,dom:'M',sub:'inhoud',naam:'Inhoud in m³ en liters',
  uitleg:'1 m³ = 1000 liter (1 m = 10 dm, dus 10 × 10 × 10 = 1000 dm³ en 1 dm³ = 1 liter).',
  gen(r){ return {l:r.pick([2,3,4,5,6]),b:r.pick([1.5,2,2.5,3]),h:r.pick([0.4,0.5,0.6,0.8]),c:r.pick(['Een opblaasbad','Een vijver','Een plantenbak op het schoolplein','Een zandbak'])} },
  vraag:v=>`${v.c} is ${nl(v.l)} m lang, ${nl(v.b)} m breed en ${nl(v.h)} m diep. Hoeveel liter water gaat erin?`,
  fig:v=>FIG.doos(v.l,v.b,v.h,nl(v.l)+' m',nl(v.b)+' m',nl(v.h)+' m'),
  antw:v=>rondaf(v.l*v.b*v.h*1000,2), eenheid:'liter',
  stappen:v=>[st(`${nl(v.l)} × ${nl(v.b)} × ${nl(v.h)} = ${nl(v.l*v.b*v.h)} m³`,rondaf(v.l*v.b*v.h,4)),st(`1 m³ = 1000 liter`,1000),st(`${nl(v.l*v.b*v.h)} × 1000 = ${nl(v.l*v.b*v.h*1000)} liter`,rondaf(v.l*v.b*v.h*1000,2))],
  fouten:v=>[[rondaf(v.l*v.b*v.h,4),'Dat is in m³. Een m³ is 1000 liter.'],[rondaf(v.l*v.b*v.h*100,2),'1 m³ is 1000 liter, niet 100.'],[rondaf(v.l*v.b*v.h*10,2),'1 m³ is 1000 liter.']],
  anders:v=>`Reken eerst om naar dm: ${v.l*10} dm × ${v.b*10} dm × ${v.h*10} dm = ${nl(v.l*v.b*v.h*1000)} dm³. En 1 dm³ = 1 liter.`
});
L({id:'M3.hoeken',niv:7,dom:'M',sub:'meetkunde',naam:'Hoeken in driehoeken en vierhoeken',
  uitleg:'De drie hoeken van een driehoek zijn samen 180°. De vier hoeken van een vierhoek zijn samen 360°. Een gestrekte hoek (rechte lijn) is 180°.',
  gen(r){ const type=r.pick(['driehoek','vierhoek','lijn']); let h; if(type==='driehoek'){ const a=r.int(25,90),b=r.int(20,150-a); h=[a,b] } else if(type==='vierhoek'){ const a=r.int(60,120),b=r.int(50,120),c=r.int(50,110); h=[a,b,c] } else h=[r.int(25,155)]; return {type,h} },
  vraag:v=>v.type==='driehoek'?`In een driehoek zijn twee hoeken ${v.h[0]}° en ${v.h[1]}°. Hoe groot is de derde hoek?`:v.type==='vierhoek'?`In een vierhoek zijn drie hoeken ${v.h.join('°, ')}°. Hoe groot is de vierde hoek?`:`Twee hoeken liggen naast elkaar op een rechte lijn. De ene is ${v.h[0]}°. Hoe groot is de andere?`,
  antw:v=>(v.type==='vierhoek'?360:180)-v.h.reduce((a,b)=>a+b,0), eenheid:'°',
  stappen:v=>[st(`Samen: ${v.type==='vierhoek'?360:180}°`,v.type==='vierhoek'?360:180),st(`Bekend: ${v.h.join(' + ')} = ${v.h.reduce((a,b)=>a+b,0)}°`,v.h.reduce((a,b)=>a+b,0)),st(`Over: ${(v.type==='vierhoek'?360:180)-v.h.reduce((a,b)=>a+b,0)}°`,(v.type==='vierhoek'?360:180)-v.h.reduce((a,b)=>a+b,0))],
  fouten:v=>[[(v.type==='vierhoek'?180:360)-v.h.reduce((a,b)=>a+b,0),v.type==='vierhoek'?'Een vierhoek heeft samen 360°, niet 180°.':'Samen is het hier 180°, niet 360°.'],[Math.abs(90-v.h[0]),'Alleen bij een rechte hoek gaat het om 90°.']],
  anders:v=>v.type==='driehoek'?'Scheur de drie hoeken van een papieren driehoek af en leg ze tegen elkaar: samen vormen ze een rechte lijn, 180°.':v.type==='vierhoek'?'Trek een lijn van hoek naar hoek: de vierhoek valt uiteen in twee driehoeken, 2 × 180° = 360°.':'Een rechte lijn is een halve draai: 180°.'
});
// ---------- Verbanden ----------
L({id:'B3.formule',niv:7,dom:'B',sub:'formules',naam:'Formule met letters invullen',verwar:['B3.tweelijnen'],
  uitleg:'Vervang de letter door het getal. Let op: 2,40a betekent 2,40 × a. Eerst keer, dan plus.',
  gen(r){ const c=r.pick([['taxirit','K','a','het aantal km',[2.2,2.4,2.5,3],[3,3.5,4,5],'km'],['mobiel abonnement','K','g','het aantal GB extra',[1.5,2,2.5,3],[8,10,12,15],'GB'],['fotoafdruk-service','K','f','het aantal foto\'s',[0.15,0.2,0.25,0.3],[2,2.5,3,4],'foto\'s']]); const a=r.pick(c[4]),b=r.pick(c[5]),x=r.int(4,24); return {c,a,b,x} },
  vraag:v=>`Voor een ${v.c[0]} geldt de formule <b>${v.c[1]} = ${nl(v.a)}${v.c[2]} + ${nl(v.b)}</b>. Hierin is ${v.c[1]} de prijs in euro en ${v.c[2]} ${v.c[3]}. Bereken ${v.c[1]} bij ${v.x} ${v.c[6]}.`,
  antw:v=>rondaf(v.a*v.x+v.b,2), eenheid:'€',
  stappen:v=>[st(`${v.c[1]} = ${nl(v.a)} × ${v.x} + ${nl(v.b)}`),st(`${nl(v.a)} × ${v.x} = ${nl(v.a*v.x)}`,rondaf(v.a*v.x,2)),st(`${nl(v.a*v.x)} + ${nl(v.b)} = ${nl(v.a*v.x+v.b)}`,rondaf(v.a*v.x+v.b,2))],
  fouten:v=>[[rondaf(v.a*(v.x+v.b),2),'Eerst keer, dan plus. Het vaste bedrag doe je niet keer het aantal.'],[rondaf(v.a*v.x,2),'Je bent het vaste bedrag vergeten.'],[rondaf(v.a+v.x+v.b,2),`${nl(v.a)}${v.c[2]} betekent ${nl(v.a)} keer ${v.c[2]}.`]],
  anders:v=>`Schrijf de formule over en zet op de plek van ${v.c[2]} het getal tussen haakjes: ${v.c[1]} = ${nl(v.a)} × (${v.x}) + ${nl(v.b)}. Reken dan eerst de keersom.`
});
L({id:'B3.tweelijnen',niv:7,dom:'B',sub:'grafieken',naam:'Twee lijnen vergelijken: wanneer even duur?',verwar:['B3.formule'],
  uitleg:'Twee abonnementen zijn even duur waar de lijnen elkaar snijden. Je kunt ook een tabel maken en kijken wanneer de bedragen gelijk zijn.',
  gen(r){ let a1,b1,a2,b2,x; do{ a1=r.int(0,4)*5; b1=r.int(4,10); b2=r.int(1,b1-2); x=r.int(2,8); a2=a1+(b1-b2)*x }while(a2>60); return {a1,b1,a2,b2,x,c:r.pick(['sportschool','bowlingbaan','klimhal','escaperoom-pas'])} },
  vraag:v=>`Een ${v.c} heeft twee tarieven. Tarief A: ${eur(v.a1)} inschrijving + ${eur(v.b1)} per bezoek. Tarief B: ${eur(v.a2)} inschrijving + ${eur(v.b2)} per bezoek. Bij hoeveel bezoeken kosten ze evenveel?`,
  fig:v=>FIG.grafiek([{punten:[[0,v.a1],[10,v.a1+10*v.b1]],naam:'Tarief A'},{punten:[[0,v.a2],[10,v.a2+10*v.b2]],naam:'Tarief B'}],{xmax:10,xs:1,ymax:Math.ceil(Math.max(v.a1+10*v.b1,v.a2+10*v.b2)/20)*20,ys:20,xl:'aantal bezoeken',yl:'kosten (€)'}),
  antw:v=>v.x,
  stappen:v=>[st(`Verschil inschrijving: ${v.a2} − ${v.a1} = ${v.a2-v.a1}`,v.a2-v.a1),st(`Per bezoek scheelt het ${v.b1} − ${v.b2} = ${v.b1-v.b2}`,v.b1-v.b2),st(`${v.a2-v.a1} : ${v.b1-v.b2} = ${v.x} bezoeken`,v.x)],
  tabel:v=>({kop:['Bezoeken','A (€)','B (€)'],rijen:[[0,v.a1,v.a2],[v.x-1,v.a1+(v.x-1)*v.b1,v.a2+(v.x-1)*v.b2],[v.x,v.a1+v.x*v.b1,v.a2+v.x*v.b2]],leeg:[[2,1],[2,2]]}),
  fouten:v=>[[v.a2-v.a1,'Dat is het verschil in inschrijfgeld. Kijk per bezoek hoeveel dat verschil kleiner wordt.'],[v.x+1,'Controleer: reken bij beide tarieven de kosten uit.'],[v.x-1,'Controleer: reken bij beide tarieven de kosten uit.']],
  anders:v=>({tekst:'Maak een tabel en kijk wanneer de bedragen gelijk zijn.',tabel:{kop:['Bezoeken','A (€)','B (€)'],rijen:Array.from({length:Math.min(v.x+2,10)},(_,i)=>[i,v.a1+i*v.b1,v.a2+i*v.b2])}})
});
L({id:'B3.mediaan',niv:7,dom:'B',sub:'statistiek',naam:'Mediaan en modus',verwar:['B2.gemiddelde'],
  uitleg:'Mediaan: zet de getallen op volgorde; het middelste getal is de mediaan (bij een even aantal: het gemiddelde van de middelste twee). Modus: het getal dat het vaakst voorkomt.',
  gen(r){ const wat=r.pick(['mediaan','modus']); const n=wat==='mediaan'?r.pick([5,7,9,6,8]):r.int(7,10); const c=r.int(0,3), [lo,hi]=[[1,10],[6,11],[0,6],[1,10]][c]; let w; do{ w=Array.from({length:n},()=>r.int(lo,hi)); if(wat==='modus'){ const m=r.pick(w); w[r.int(0,n-1)]=m; w[r.int(0,n-1)]=m } }while(wat==='modus'&&!uniekeModus(w)); return {wat,w,c} },
  vraag:v=>`Dit zijn ${['de cijfers voor een toets in een groep','de aantallen uren slaap van leerlingen in een klas','de aantallen doelpunten per wedstrijd van een team','de aantallen berichtjes per uur van een groep vrienden'][v.c||0]}: ${v.w.join(', ')}. Wat is de ${v.wat}?`,
  antw:v=>v.wat==='mediaan'?mediaan(v.w):modusVan(v.w),
  stappen:v=>{ const z=[...v.w].sort((a,b)=>a-b); return v.wat==='mediaan'?[st(`Op volgorde: ${z.join(', ')}`),st(z.length%2?`Het middelste getal (nummer ${(z.length+1)/2}) is ${mediaan(v.w)}`:`De middelste twee: ${z[z.length/2-1]} en ${z[z.length/2]}, gemiddeld ${nl(mediaan(v.w))}`,mediaan(v.w))]:[st(`Op volgorde: ${z.join(', ')}`),st(`${modusVan(v.w)} komt het vaakst voor`,modusVan(v.w))] },
  fouten:v=>[[v.wat==='mediaan'?v.w[Math.floor(v.w.length/2)]:mediaan(v.w),v.wat==='mediaan'?'Zet de getallen eerst op volgorde.':'Dat is de mediaan. De modus is het getal dat het vaakst voorkomt.'],[rondaf(v.w.reduce((a,b)=>a+b,0)/v.w.length,2),'Dat is het gemiddelde.'],[Math.max(...v.w),'Dat is het grootste getal.']],
  anders:v=>`Schrijf alle getallen op kaartjes en leg ze op volgorde. Streep steeds de kleinste en de grootste weg. Wat overblijft in het midden is de mediaan.`
});
function mediaan(w){ const z=[...w].sort((a,b)=>a-b),n=z.length; return n%2?z[(n-1)/2]:(z[n/2-1]+z[n/2])/2 }
function telVan(w){ const t={}; w.forEach(x=>t[x]=(t[x]||0)+1); return t }
function uniekeModus(w){ const t=telVan(w),m=Math.max(...Object.values(t)); return Object.values(t).filter(x=>x===m).length===1&&m>1 }
function modusVan(w){ const t=telVan(w); return +Object.keys(t).sort((a,b)=>t[b]-t[a])[0] }
L({id:'B3.procenttabel',niv:7,dom:'B',sub:'tabellen',naam:'Percentages uit een tabel',verwar:['V3.hoeveelprocent'],
  uitleg:'Tel eerst het totaal uit de tabel. Deel daarna het aantal door het totaal en doe keer 100.',
  gen(r){ const s=r.shuffle(['TikTok','YouTube','Instagram','Snapchat','WhatsApp']).slice(0,4); let w; do{ w=s.map(()=>r.int(2,14)) }while(![20,25,40,50].includes(w.reduce((a,b)=>a+b,0))); return {s,w,i:r.int(0,3)} },
  vraag:v=>`In een klas is gevraagd welke app ze het meest gebruiken.<div class="vtabel">${vtabelHtml(['App','Aantal leerlingen'],v.s.map((x,k)=>[x,v.w[k]]))}</div>Hoeveel procent van de klas kiest ${v.s[v.i]}?`,
  antw:v=>100*v.w[v.i]/v.w.reduce((a,b)=>a+b,0), eenheid:'%',
  stappen:v=>{ const t=v.w.reduce((a,b)=>a+b,0); return [st(`Totaal: ${v.w.join(' + ')} = ${t}`,t),st(`${v.w[v.i]} : ${t} = ${nl(v.w[v.i]/t)}`,v.w[v.i]/t),st(`${nl(v.w[v.i]/t)} × 100 = ${nl(100*v.w[v.i]/t)}%`,100*v.w[v.i]/t)] },
  fouten:v=>{ const t=v.w.reduce((a,b)=>a+b,0); return [[v.w[v.i],'Dat is het aantal leerlingen, geen percentage.'],[rondaf(100*v.w[v.i]/30,2),'Gebruik het echte totaal uit de tabel.'],[rondaf(v.w[v.i]/t,4),'Doe nog keer 100 voor procent.']] },
  anders:v=>{ const t=v.w.reduce((a,b)=>a+b,0); return ({tekst:`Het totaal is ${t}. Maak er 100 van in een verhoudingstabel.`,tabel:{kop:['Leerlingen','Procent'],rijen:[[t,100],[1,rondaf(100/t,2)],[v.w[v.i],100*v.w[v.i]/t]]}}) }
});

// ===== Niveau 4 · 2F · ongeveer 2e klas =====
// ---------- Getallen ----------
L({id:'G4.afronden',niv:8,dom:'G',sub:'getalbegrip',naam:'Afronden op decimalen in een context',rm:true,
  uitleg:'Rond af op het aantal decimalen dat past bij de situatie: geld op 2 decimalen (centen), en kijk bij afronden naar het eerstvolgende cijfer.',
  gen(r){ const type=r.pick(['geld','deel']); if(type==='geld'){ let t,n; do{ t=r.int(1000,9000); n=r.pick([3,6,7,9,11,12]) }while((t%n)===0||Math.round(t/n*1000)%10===5); return {type,t,n} } let a,b; do{ a=r.int(20,99); b=r.pick([3,6,7,9,11]) }while(a%b===0||Math.round(a/b*100)%10===5); return {type,a,b} },
  vraag:v=>v.type==='geld'?`Met ${v.n} vrienden huren jullie een sloep voor ${eur(c2e(v.t))}. Hoeveel betaalt ieder? Rond af op centen.`:`Een fietstocht van ${v.a} km wordt verdeeld in ${v.b} gelijke etappes. Hoe lang is één etappe? Rond af op 1 decimaal.`,
  antw:v=>v.type==='geld'?rondaf(v.t/v.n/100,2):rondaf(v.a/v.b,1), eenheid:v=>v.type==='geld'?'€':'km',
  stappen:v=>v.type==='geld'?[st(`${nl(c2e(v.t))} : ${v.n} = ${nl(v.t/v.n/100,5)}…`),st(`Het derde cijfer achter de komma is ${Math.floor(v.t/v.n*10)%10}, dus ${Math.floor(v.t/v.n*10)%10>=5?'naar boven':'naar beneden'}.`,Math.floor(v.t/v.n*10)%10),st(`Afgerond: ${eur(rondaf(v.t/v.n/100,2))}`,rondaf(v.t/v.n/100,2))]:[st(`${v.a} : ${v.b} = ${nl(v.a/v.b,4)}…`),st(`Het tweede cijfer achter de komma is ${Math.floor(v.a/v.b*100)%10}`,Math.floor(v.a/v.b*100)%10),st(`Afgerond: ${nl(rondaf(v.a/v.b,1))} km`,rondaf(v.a/v.b,1))],
  fouten:v=>v.type==='geld'?[[Math.floor(v.t/v.n)/100,'Je hebt de cijfers afgekapt in plaats van afgerond.'],[rondaf(v.t/v.n/100,1),'Bij geld rond je af op centen: 2 cijfers achter de komma.'],[Math.ceil(v.t/v.n)/100,'Kijk naar het derde cijfer: is dat 5 of meer?']]:[[Math.floor(v.a/v.b*10)/10,'Je hebt afgekapt in plaats van afgerond.'],[Math.round(v.a/v.b),'Rond af op 1 decimaal, niet op een heel getal.'],[rondaf(v.a/v.b,2),'Rond af op 1 decimaal.']],
  anders:v=>`Zet het getal op een getallenlijn tussen de twee mogelijke afgeronde waarden en kijk welke het dichtstbij ligt.`
});
L({id:'G4.miljoen',niv:8,dom:'G',sub:'getalbegrip',naam:'Grote getallen: duizend, miljoen, miljard',dec:3,
  uitleg:'1 miljoen = 1.000.000 (6 nullen), 1 miljard = 1.000.000.000 (9 nullen). 2,4 miljoen = 2,4 × 1.000.000 = 2.400.000.',
  gen(r){ const naarGetal=r.ja(); const [c,e,x]=r.pick([['Een video heeft',['miljoen',1e6],r.pick([1.2,2.4,3.5,0.8,17.5,4.25])],['Een video heeft',['miljard',1e9],r.pick([1.2,2.4,3.5])],['Een stad heeft',['duizend',1e3],r.pick([17.5,42.5,85,120,350])],['Een land heeft',['miljoen',1e6],r.pick([17.5,8.6,4.25,11.6,6.8])],['Een game is gedownload door',['miljoen',1e6],r.pick([1.2,2.4,0.8,6.8,0.35])]]); return {naarGetal,x,e,c} }, // aantal past bij de context
  vraag:v=>v.naarGetal?`${v.c} ${nl(v.x)} ${v.e[0]} ${v.c.includes('video')?'views':v.c.includes('game')?'spelers':'inwoners'}. Schrijf dit getal helemaal uit (zonder het woord ${v.e[0]}).`:`${v.c} ${nl(v.x*v.e[1],0)} ${v.c.includes('video')?'views':v.c.includes('game')?'spelers':'inwoners'}. Hoeveel ${v.e[0]} is dat?`,
  antw:v=>v.naarGetal?rondaf(v.x*v.e[1],0):v.x, eenheid:v=>v.naarGetal?'':v.e[0],
  stappen:v=>[st(`1 ${v.e[0]} = ${nl(v.e[1],0)}`,v.e[1]),st(v.naarGetal?`${nl(v.x)} × ${nl(v.e[1],0)} = ${nl(v.x*v.e[1],0)}`:`${nl(v.x*v.e[1],0)} : ${nl(v.e[1],0)} = ${nl(v.x)}`,v.naarGetal?rondaf(v.x*v.e[1],0):v.x)],
  fouten:v=>v.naarGetal?[[rondaf(v.x*v.e[1]/10,0),'Tel de nullen: 1 '+v.e[0]+' heeft er '+Math.log10(v.e[1])+'.'],[rondaf(v.x*v.e[1]*10,0),'Tel de nullen: 1 '+v.e[0]+' heeft er '+Math.log10(v.e[1])+'.']]:[[v.x*10,'Kijk goed hoeveel nullen 1 '+v.e[0]+' heeft.'],[v.x/10,'Kijk goed hoeveel nullen 1 '+v.e[0]+' heeft.']],
  anders:v=>`Schrijf het getal in groepjes van drie cijfers: duizenden, miljoenen, miljarden. Elke groep van drie is een stap van × 1000.`
});
L({id:'G4.negatief',niv:8,dom:'G',sub:'negatief',naam:'Rekenen met negatieve getallen',negatief:true,
  uitleg:'Plus een negatief getal = min. Min een negatief getal = plus. Keer of delen: twee mintekens geven een plus, één minteken geeft een min.',
  gen(r){ const op=r.pick(['+','−','×',':']); let a=r.int(-15,15)||-3,b=r.int(-12,12)||-4; if(a>0&&b>0) b=-b; if(op===':'){ const q=r.int(-9,9)||-2; a=q*b } return {a,b,op} },
  vraag:v=>`Reken uit: <b>${nl(v.a)} ${v.op} ${v.b<0?'('+nl(v.b)+')':v.b}</b>`,
  antw:v=>({'+':v.a+v.b,'−':v.a-v.b,'×':v.a*v.b,':':v.a/v.b})[v.op],
  stappen:v=>({'+':[st(`${nl(v.a)} + ${v.b<0?'('+nl(v.b)+')':v.b}${v.b<0?` = ${nl(v.a)} − ${-v.b}`:''}`),st(`= ${nl(v.a+v.b)}`,v.a+v.b)],'−':[st(`${nl(v.a)} − ${v.b<0?'('+nl(v.b)+')':v.b}${v.b<0?` = ${nl(v.a)} + ${-v.b}`:''}`),st(`= ${nl(v.a-v.b)}`,v.a-v.b)],'×':[st(`${Math.abs(v.a)} × ${Math.abs(v.b)} = ${Math.abs(v.a*v.b)}`,Math.abs(v.a*v.b)),st(`${(v.a<0)!==(v.b<0)?'Eén minteken: min':'Twee mintekens (of geen): plus'}`),st(`= ${nl(v.a*v.b)}`,v.a*v.b)],':':[st(`${Math.abs(v.a)} : ${Math.abs(v.b)} = ${Math.abs(v.a/v.b)}`,Math.abs(v.a/v.b)),st(`${(v.a<0)!==(v.b<0)?'Eén minteken: min':'Twee mintekens (of geen): plus'}`),st(`= ${nl(v.a/v.b)}`,v.a/v.b)]})[v.op],
  fouten:v=>{ const g=({'+':v.a+v.b,'−':v.a-v.b,'×':v.a*v.b,':':v.a/v.b})[v.op]; return [[-g,'Let op het minteken.'],[({'+':v.a-v.b,'−':v.a+v.b,'×':v.a+v.b,':':v.a*v.b})[v.op],v.op==='−'?'Min een negatief getal wordt plus.':v.op==='+'?'Plus een negatief getal wordt min.':'Kijk goed welke bewerking er staat.'],[({'+':Math.abs(v.a)+Math.abs(v.b),'−':Math.abs(v.a)-Math.abs(v.b),'×':Math.abs(v.a*v.b),':':Math.abs(v.a/v.b)})[v.op],'Je liet de mintekens weg.']] },
  anders:v=>v.op==='+'||v.op==='−'?({tekst:'Gebruik de getallenlijn: begin bij het eerste getal en zet stappen.',svg:FIG.lijn(Math.min(v.a,v.a+v.b,v.a-v.b)-1,Math.max(v.a,v.a+v.b,v.a-v.b)+1,1,[{x:v.a,label:nl(v.a)},{x:v.op==='+'?v.a+v.b:v.a-v.b,label:'?',k:'b'}],5)}):`Reken eerst zonder mintekens. Tel daarna de mintekens: een even aantal geeft plus, een oneven aantal min.`,
  negatief2:true
});
L({id:'G4.kommakeerkomma',niv:8,dom:'G',sub:'komma',naam:'Kommagetal keer kommagetal',rm:false,verwar:['G4.afronden'],
  uitleg:'Reken zonder komma\'s. Tel daarna hoeveel cijfers er in totaal achter de komma stonden, en zet de komma terug. Schat altijd ter controle.',
  gen(r){ return {kg:r.int(11,39)/10,p:r.int(12,49)/10,w:r.pick(['appels','mandarijnen','druiven','tomaten','kersen'])} },
  vraag:v=>`Op de markt kosten ${v.w} ${eur(v.p)} per kilo. Je koopt ${nl(v.kg)} kg. Wat betaal je?`,
  antw:v=>rondaf(v.kg*v.p,2), eenheid:'€',
  stappen:v=>[st(`Zonder komma's: ${Math.round(v.kg*10)} × ${Math.round(v.p*10)} = ${Math.round(v.kg*10)*Math.round(v.p*10)}`,Math.round(v.kg*10)*Math.round(v.p*10)),st(`Twee cijfers achter de komma: ${nl(rondaf(v.kg*v.p,2))}`,rondaf(v.kg*v.p,2)),st(`Schatting: ${Math.round(v.kg)} × ${Math.round(v.p)} ≈ ${Math.round(v.kg)*Math.round(v.p)}, dat past.`)],
  fouten:v=>[[rondaf(v.kg*v.p*10,2),'De komma staat verkeerd. Schat eerst ongeveer.'],[rondaf(v.kg*v.p/10,2),'De komma staat verkeerd. Schat eerst ongeveer.'],[rondaf(Math.floor(v.kg)*v.p+(v.kg%1),2),'Je moet de hele kilo\'s én het stuk achter de komma met de prijs vermenigvuldigen.']],
  anders:v=>`Splits: ${Math.floor(v.kg)} kg kost ${Math.floor(v.kg)} × ${eur(v.p)} = ${eur(Math.floor(v.kg)*v.p)}. En ${nl(rondaf(v.kg%1,1))} kg kost ${nl(rondaf(v.kg%1,1))} × ${eur(v.p)} = ${eur(rondaf((v.kg%1)*v.p,2))}. Samen ${eur(rondaf(v.kg*v.p,2))}.`
});
// ---------- Verhoudingen ----------
L({id:'V4.terugrekenen',niv:8,dom:'V',sub:'pverandering',naam:'Terugrekenen naar de oude prijs',verwar:['V3.korting','V4.btw'],rm:true,
  uitleg:'De nieuwe prijs is een percentage van de OUDE prijs. Bij 20% korting is de nieuwe prijs 80%. Reken via 1% terug naar 100%.',
  gen(r){ let k,o; do{ k=r.pick([10,15,20,25,30,40]); o=r.pick([40,60,70,80,90,120,150,200,240,300,450,600,1200,1800]) }while((o*(100-k))%100!==0); const omhoog=r.ja(.3); return {k,o,omhoog,n:rondaf(o*(omhoog?100+k:100-k)/100,2),d:({40:'pet',60:'scooterhelm',70:'sporttas',80:'winterjas',90:'paar voetbalschoenen',120:'skateboard',150:'tent',200:'gameconsole',240:'telefoon',300:'telefoon',450:'laptop',600:'laptop',1200:'e-bike',1800:'e-bike'})[o]} }, // product past bij de prijs
  vraag:v=>v.omhoog?`De prijs van een ${v.d} is met ${v.k}% verhoogd. Nu kost hij ${eur(v.n)}. Wat was de oude prijs?`:`Na ${v.k}% korting kost een ${v.d} nog ${eur(v.n)}. Wat was de oude prijs?`,
  antw:v=>v.o, eenheid:'€',
  stappen:v=>{ const p=v.omhoog?100+v.k:100-v.k; return [st(`${eur(v.n)} is ${p}% van de oude prijs`,p),st(`1% = ${nl(v.n)} : ${p} = ${nl(v.n/p)}`,rondaf(v.n/p,4)),st(`100% = ${nl(v.n/p)} × 100 = ${eur(v.o)}`,v.o)] },
  tabel:v=>{ const p=v.omhoog?100+v.k:100-v.k; return {kop:['Procent','Bedrag (€)'],rijen:[[p,v.n],[1,rondaf(v.n/p,4)],[100,v.o]],leeg:[[2,1]]} },
  fouten:v=>v.omhoog?[[rondaf(v.n*(100-v.k)/100,2),'Je haalde '+v.k+'% van de nieuwe prijs af. De '+v.k+'% hoorde bij de OUDE prijs.'],[rondaf(v.n*(100+v.k)/100,2),'Je rekende nog een keer '+v.k+'% erbij.'],[v.n-v.k,'Procent is geen bedrag in euro.']]:[[rondaf(v.n*(100+v.k)/100,2),'Je nam '+v.k+'% van de nieuwe prijs. De korting hoorde bij de OUDE prijs.'],[rondaf(v.n*(100-v.k)/100,2),'Je rekende nog een keer korting. Je moet juist terug naar 100%.'],[v.n+v.k,'Procent is geen bedrag in euro.']],
  anders:v=>{ const p=v.omhoog?100+v.k:100-v.k; return ({tekst:`Zet het in een verhoudingstabel: ${p}% hoort bij ${eur(v.n)}. Deel door ${p} en doe keer 100.`,tabel:{kop:['Procent','Bedrag (€)'],rijen:[[p,v.n],[1,rondaf(v.n/p,4)],[100,v.o]]}}) },
  sab:v=>{ if(v.omhoog){ const f=rondaf(v.n*(100-v.k)/100,2); return {intro:`Na een verhoging van ${v.k}% kost een ${v.d} ${eur(v.n)}. Ravi rekent de oude prijs uit.`,stappen:[`De verhoging is ${v.k}% van de oude prijs.`,`${v.k}% van ${nl(v.n)} = ${nl(v.n*v.k/100)}`,`Oude prijs = ${nl(v.n)} − ${nl(v.n*v.k/100)}`,`Antwoord: ${eur(f)}`],fout:1,juist:v.o,check:f,eenheid:'€',vraag:'Wat was de oude prijs echt?',uitleg:`Ravi neemt ${v.k}% van de NIEUWE prijs. Maar ${eur(v.n)} is ${100+v.k}% van de oude prijs.`,goed:[`${100+v.k}% = ${eur(v.n)}`,`1% = ${nl(v.n/(100+v.k))}`,`100% = ${eur(v.o)}`]} }
    const f=rondaf(v.n*(100+v.k)/100,2); return {intro:`Na ${v.k}% korting kost een ${v.d} nog ${eur(v.n)}. Ravi rekent de oude prijs uit.`,stappen:[`De korting is ${v.k}% van de oude prijs.`,`${v.k}% van ${nl(v.n)} = ${nl(v.n*v.k/100)}`,`Oude prijs = ${nl(v.n)} + ${nl(v.n*v.k/100)}`,`Antwoord: ${eur(f)}`],fout:1,juist:v.o,check:f,eenheid:'€',vraag:'Wat was de oude prijs echt?',uitleg:`Ravi neemt ${v.k}% van de NIEUWE prijs. Maar ${eur(v.n)} is ${100-v.k}% van de oude prijs.`,goed:[`${100-v.k}% = ${eur(v.n)}`,`1% = ${nl(v.n/(100-v.k))}`,`100% = ${eur(v.o)}`]} }
});
L({id:'V4.btw',niv:8,dom:'V',sub:'procent',naam:'Btw erbij rekenen',verwar:['V4.terugrekenen'],rm:true,
  uitleg:'Btw komt bovenop de prijs. Bij 21% btw betaal je 121% van de prijs zonder btw: prijs × 1,21. Bij 9% btw: × 1,09.',
  gen(r){ const b=r.pick([21,9]); let x; do{ x=r.pick([20,40,50,80,100,150,200,250,300,400,500,1000]) }while((x*b)%100!==0&&(x*b)%10!==0); return {b,x,d:b===21?r.pick(['laptop','fiets','koptelefoon','bureaustoel']):r.pick(['boodschappen voor een feestje','schoolboeken','bloemen','een taart'])} },
  vraag:v=>`De prijs van ${v.b===21?'een '+v.d:v.d} is ${eur(v.x)} zonder btw. Er komt ${v.b}% btw bij. Wat is de prijs met btw?`,
  antw:v=>rondaf(v.x*(100+v.b)/100,2), eenheid:'€',
  stappen:v=>[st(`Met btw is het ${100+v.b}% = ${nl((100+v.b)/100)}`,(100+v.b)/100),st(`${nl((100+v.b)/100)} × ${v.x} = ${eur(v.x*(100+v.b)/100)}`,rondaf(v.x*(100+v.b)/100,2))],
  fouten:v=>[[rondaf(v.x*v.b/100,2),'Dat is alleen de btw. De vraag is de prijs mét btw.'],[v.x+v.b,'Btw is een percentage, geen bedrag in euro.'],[rondaf(v.x*(100-v.b)/100,2),'Btw komt erbij, niet eraf.']],
  anders:v=>({tekst:`Teken een balk van 100% en zet er ${v.b}% achter.`,svg:FIG.balk([{w:100,label:`100% = ${eur(v.x)}`,k:'b'},{w:v.b,label:`${v.b}%`,k:'a'}],`${100+v.b}%`)})
});
L({id:'V4.recept',niv:8,dom:'V',sub:'vtabel',naam:'Een recept omrekenen',
  uitleg:'Reken eerst terug naar 1 persoon (of naar een handig aantal), dan naar het aantal personen dat je nodig hebt.',
  gen(r){ let p1,p2,q; const gerecht=r.pick(['pannenkoeken','pasta pesto','wraps','curry']); const ing=r.pick({pannenkoeken:[['bloem','gram',[200,240,300,360,400,500]],['melk','ml',[250,300,400,500,600]]],'pasta pesto':[['pasta','gram',[300,400,500,600]]],wraps:[['kipfilet','gram',[400,480,600]]],curry:[['kipfilet','gram',[400,480,600]],['kokosmelk','ml',[250,400,500]]]}[gerecht]); do{ p1=r.pick([2,3,4,6]); p2=r.pick([3,5,6,8,9,10]); q=r.pick(ing[2]) }while(p1===p2||(q*p2)%p1!==0); return {p1,p2,q,ing,gerecht} },
  vraag:v=>`Voor ${v.gerecht} voor ${v.p1} personen heb je ${v.q} ${v.ing[1]} ${v.ing[0]} nodig. Hoeveel ${v.ing[1]} ${v.ing[0]} heb je nodig voor ${v.p2} personen?`,
  antw:v=>v.q*v.p2/v.p1, eenheid:v=>v.ing[1],
  stappen:v=>[st(`1 persoon: ${v.q} : ${v.p1} = ${nl(v.q/v.p1)}`,rondaf(v.q/v.p1,4)),st(`${v.p2} personen: ${v.p2} × ${nl(v.q/v.p1)} = ${nl(v.q*v.p2/v.p1)}`,v.q*v.p2/v.p1)],
  tabel:v=>({kop:['Personen',v.ing[0]+' ('+v.ing[1]+')'],rijen:[[v.p1,v.q],[1,rondaf(v.q/v.p1,4)],[v.p2,v.q*v.p2/v.p1]],leeg:[[2,1]]}),
  fouten:v=>[[v.q+(v.p2-v.p1),'Je telde het verschil in personen op. Je moet vermenigvuldigen of delen.'],[rondaf(v.q*v.p1/v.p2,2),'Je hebt de verhouding omgedraaid. '+(v.p2>v.p1?'Meer':'Minder')+' personen betekent '+(v.p2>v.p1?'meer':'minder')+' '+v.ing[0]+'.'],[v.q*v.p2,'Je vergat eerst terug te rekenen naar 1 persoon.']],
  anders:v=>({tekst:'Verhoudingstabel via 1 persoon:',tabel:{kop:['Personen',v.ing[1]],rijen:[[v.p1,v.q],[1,rondaf(v.q/v.p1,4)],[v.p2,v.q*v.p2/v.p1]]}})
});
L({id:'V4.procentverandering',niv:8,dom:'V',sub:'pverandering',naam:'Toename of afname in procenten',rm:true,verwar:['V4.terugrekenen'],
  uitleg:'Procentuele verandering = (nieuw − oud) : oud × 100%. Je deelt altijd door de OUDE waarde.',
  gen(r){ let o,p; do{ o=r.pick([20,25,40,50,60,80,120,200,250,400,500]); p=r.pick([-40,-30,-25,-20,-15,-10,5,10,15,20,25,30,50,60,75]) }while((o*p)%100!==0); return {o,p,n:o*(100+p)/100,c:r.pick([['Een kanaal had','volgers en nu'],['Een kaartje kostte','euro en nu'],['De oefentijd per week was','minuten en nu']])} },
  vraag:v=>`${v.c[0]} ${nl(v.o)} ${v.c[1]} ${nl(v.n)}. Met hoeveel procent is het ${v.p>0?'gestegen':'gedaald'}?`,
  antw:v=>Math.abs(v.p), eenheid:'%',
  stappen:v=>[st(`Verschil: ${nl(v.n)} − ${nl(v.o)} = ${nl(v.n-v.o)}`,v.n-v.o),st(`Delen door de oude waarde: ${nl(v.n-v.o)} : ${nl(v.o)} = ${nl((v.n-v.o)/v.o)}`,rondaf((v.n-v.o)/v.o,4)),st(`× 100 = ${nl(Math.abs(v.p))}% ${v.p>0?'stijging':'daling'}`,Math.abs(v.p))],
  fouten:v=>[[rondaf(Math.abs(100*(v.n-v.o)/v.n),2),'Je deelde door de nieuwe waarde. Deel altijd door de oude waarde.'],[Math.abs(v.n-v.o),'Dat is het verschil, geen percentage.'],[rondaf(100*v.n/v.o,2),'Dat is de nieuwe waarde in procenten van de oude. De verandering is het verschil met 100%.']],
  anders:v=>({tekst:'De oude waarde is 100%. Zet het verschil in een verhoudingstabel.',tabel:{kop:['Waarde','Procent'],rijen:[[v.o,100],[Math.abs(v.n-v.o),Math.abs(v.p)]]}}),
  v3:v=>({vraag:`${v.c[0]} ${nl(v.o)} ${v.c[1]} ${nl(v.n)}. Leg uit met hoeveel procent het ${v.p>0?'gestegen':'gedaald'} is.`,
    goed:`Het verschil is ${nl(Math.abs(v.n-v.o))}. Ten opzichte van de oude waarde: ${nl(Math.abs(v.n-v.o))} : ${nl(v.o)} = ${nl(Math.abs(v.p)/100)}, dus ${Math.abs(v.p)}%.`,
    bijna:`Het verschil is ${nl(Math.abs(v.n-v.o))}, dus het is ${nl(Math.abs(v.n-v.o))}% ${v.p>0?'gestegen':'gedaald'}.`,
    fout:`${nl(Math.abs(v.n-v.o))} : ${nl(v.n)} × 100 = ${nl(rondaf(Math.abs(100*(v.n-v.o)/v.n),1))}%.`,
    kijkwijzer:['Is het verschil berekend?','Is er gedeeld door de OUDE waarde?','Is er keer 100 gedaan en staat er een %-teken?']})
});
// ---------- Meten en meetkunde ----------
L({id:'M4.snelheid',niv:8,dom:'M',sub:'tijd',naam:'Afstand, snelheid en tijd',rm:true,
  uitleg:'Afstand = snelheid × tijd, met de tijd in uren. 1 uur en 15 minuten is 1,25 uur. Of gebruik een verhoudingstabel van 60 minuten naar jouw tijd.',
  gen(r){ const wat=r.pick(['afstand','tijd']); let s,m; do{ s=r.pick([12,15,16,18,20,24,30,45,60,80,90,100,120]); m=r.pick([15,20,30,40,45,75,90,105,150]) }while((s*m)%60!==0); return {wat,s,m,km:s*m/60,c:s<=30?r.pick(['fietser','e-bike']):s<=60?'scooter':r.pick(['auto','touringcar','trein'])} },
  vraag:v=>v.wat==='afstand'?`Een ${v.c} rijdt gemiddeld ${v.s} km/u. Hoeveel km legt hij af in ${v.m>=60?Math.floor(v.m/60)+' uur'+(v.m%60?' en '+v.m%60+' minuten':''):v.m+' minuten'}?`:`Een ${v.c} rijdt gemiddeld ${v.s} km/u. Hoeveel minuten doet hij over ${nl(v.km)} km?`,
  antw:v=>v.wat==='afstand'?v.km:v.m, eenheid:v=>v.wat==='afstand'?'km':'min',
  stappen:v=>v.wat==='afstand'?[st(`${v.m} minuten = ${nl(v.m/60)} uur`,rondaf(v.m/60,4)),st(`Afstand: ${v.s} × ${nl(v.m/60)} = ${nl(v.km)} km`,v.km)]:[st(`In 60 minuten: ${v.s} km`,v.s),st(`1 km duurt ${nl(60/v.s)} minuten`,rondaf(60/v.s,4)),st(`${nl(v.km)} km: ${nl(v.km)} × ${nl(60/v.s)} = ${v.m} minuten`,v.m)],
  tabel:v=>({kop:['Minuten','Kilometer'],rijen:[[60,v.s],[v.m,v.km]],leeg:v.wat==='afstand'?[[1,1]]:[[1,0]]}),
  fouten:v=>v.wat==='afstand'?[[rondaf(v.s*v.m/100,2),`${v.m} minuten is niet ${nl(v.m/100)} uur. Deel door 60.`],[v.s*v.m,'Zet de tijd eerst om in uren.'],[rondaf(v.s/v.m*60,2),'Je hebt gedeeld in plaats van vermenigvuldigd.']]:[[rondaf(v.km/v.s,4),'Dat is de tijd in uren. Reken om naar minuten.'],[rondaf(v.km/v.s*100,2),'Een uur heeft 60 minuten, niet 100.'],[rondaf(v.s/v.km*60,2),'Je hebt de verhouding omgedraaid.']],
  anders:v=>({tekst:'Verhoudingstabel: in 60 minuten leg je de snelheid af.',tabel:{kop:['Minuten','Kilometer'],rijen:[[60,v.s],[v.m,v.km]]}})
});
L({id:'M4.cirkel',niv:8,dom:'M',sub:'oppervlak',naam:'Omtrek en oppervlakte van een cirkel',rm:true,dec:1,tol:v=>Math.max(.06,(v.wat==='omtrek'?2*Math.PI*v.r:Math.PI*v.r*v.r)*.0012),
  uitleg:'Omtrek = π × diameter (= 2 × π × straal). Oppervlakte = π × straal × straal. Gebruik π ≈ 3,14 of de π-toets.',
  gen(r){ const [c,rs,eh]=r.pick([['Een trampoline',[15,18,20,25],'dm'],['Een ronde tafel',[5,6,7,8],'dm'],['Een pizza',[12,14,15,16],'cm'],['Een rond zwembadje',[10,12,15,20],'dm'],['Een cirkelvormig grasveld',[5,6,8,10,12],'m'],['Een bierviltje',[4,5,6],'cm']]); return {r:r.pick(rs),wat:r.pick(['omtrek','opp']),c,eh,geefD:r.ja()} }, // realistische maat per voorwerp
  vraag:v=>`${v.c} heeft een ${v.geefD?'diameter van '+(2*v.r):'straal van '+v.r} ${v.eh}. Bereken de ${v.wat==='omtrek'?'omtrek':'oppervlakte'}. Rond af op 1 decimaal.`,
  fig:v=>FIG.cirkel(v.r,v.geefD?'d = '+(2*v.r):'r = '+v.r),
  antw:v=>rondaf(v.wat==='omtrek'?2*Math.PI*v.r:Math.PI*v.r*v.r,1), eenheid:v=>v.wat==='omtrek'?v.eh:v.eh+'²',
  stappen:v=>v.wat==='omtrek'?[st(`Diameter = ${2*v.r}`,2*v.r),st(`Omtrek = π × ${2*v.r} ≈ ${nl(rondaf(2*Math.PI*v.r,1))}`,rondaf(2*Math.PI*v.r,1))]:[st(`Straal = ${v.r}`,v.r),st(`Oppervlakte = π × ${v.r} × ${v.r} = π × ${v.r*v.r} ≈ ${nl(rondaf(Math.PI*v.r*v.r,1))}`,rondaf(Math.PI*v.r*v.r,1))],
  fouten:v=>v.wat==='omtrek'?[[rondaf(Math.PI*v.r,1),'Je gebruikte de straal. Omtrek = π × diameter.'],[rondaf(Math.PI*v.r*v.r,1),'Dat is de oppervlakte.'],[rondaf(4*Math.PI*v.r,1),'Je verdubbelde de diameter nog een keer.']]:[[rondaf(Math.PI*4*v.r*v.r,1),'Je gebruikte de diameter in plaats van de straal.'],[rondaf(2*Math.PI*v.r,1),'Dat is de omtrek.'],[rondaf(Math.PI*2*v.r,1),'Oppervlakte = π × straal × straal.']],
  anders:v=>v.wat==='omtrek'?`Leg een touw om de cirkel en dan langs de diameter: het touw is iets meer dan 3 keer zo lang als de diameter. Dat "iets meer dan 3" is π.`:`Een cirkel past in een vierkant van ${2*v.r} bij ${2*v.r}. De cirkel is iets meer dan driekwart daarvan: ongeveer 3,14 × ${v.r} × ${v.r}.`
});
const INH4=[['m³','dm³',1000],['dm³','cm³',1000],['m³','liter',1000],['liter','ml',1000],['cm³','ml',1],['liter','dm³',1]];
L({id:'M4.inhoudmaten',niv:8,dom:'M',sub:'inhoud',naam:'Inhoudsmaten omrekenen',dec:4,
  uitleg:'Bij inhoud is elke stap op het trappetje keer 1000 (10 × 10 × 10). Handig: 1 dm³ = 1 liter en 1 cm³ = 1 ml.',
  gen(r){ let e; do{ e=r.pick(INH4) }while(e[2]===1&&r.ja(.6)); const naarKlein=r.ja(); const g=r.pick([0.5,1.2,2,2.5,0.75,3.5,0.25,4]); return {e,naarKlein,g,k:rondaf(g*e[2],4)} },
  vraag:v=>v.naarKlein?`Hoeveel ${v.e[1]} is ${nl(v.g)} ${v.e[0]}?`:`Hoeveel ${v.e[0]} is ${nl(v.k)} ${v.e[1]}?`,
  antw:v=>v.naarKlein?v.k:v.g, eenheid:v=>v.naarKlein?v.e[1]:v.e[0],
  stappen:v=>[st(`1 ${v.e[0]} = ${nl(v.e[2])} ${v.e[1]}`,v.e[2]),st(v.naarKlein?`${nl(v.g)} × ${nl(v.e[2])} = ${nl(v.k)}`:`${nl(v.k)} : ${nl(v.e[2])} = ${nl(v.g)}`,v.naarKlein?v.k:v.g)],
  fouten:v=>v.e[2]===1?[[rondaf((v.naarKlein?v.g:v.k)*1000,4),`1 ${v.e[0]} is precies 1 ${v.e[1]}.`],[rondaf((v.naarKlein?v.g:v.k)/1000,6),`1 ${v.e[0]} is precies 1 ${v.e[1]}.`]]:v.naarKlein?[[rondaf(v.g*10,4),'Bij inhoud is het keer 1000 per stap, niet keer 10.'],[rondaf(v.g*100,4),'Bij inhoud is het keer 1000 per stap, niet keer 100.']]:[[rondaf(v.k/10,4),'Bij inhoud deel je door 1000 per stap.'],[rondaf(v.k/100,4),'Bij inhoud deel je door 1000 per stap.']],
  anders:v=>`Een kubus van 1 dm bij 1 dm bij 1 dm is precies 1 liter. Er passen 10 × 10 × 10 = 1000 kubusjes van 1 cm³ in.`,
  koppel:(v,r)=>({vraag:'Koppel de inhouden die even groot zijn.',paren:r.shuffle([['1 m³','1000 liter'],['1 dm³','1 liter'],['1 cm³','1 ml'],['0,5 liter','500 cm³'],['2 m³','2000 dm³'],['250 ml','0,25 dm³']]).slice(0,4)})
});
L({id:'M4.plattegrond',niv:8,dom:'M',sub:'oppervlak',naam:'Oppervlakte via een plattegrond met schaal',rm:true,verwar:['V3.schaal'],
  uitleg:'Reken eerst de echte lengte en breedte uit met de schaal. Bereken daarna pas de oppervlakte. (Niet eerst de oppervlakte op papier: die wordt met schaal × schaal vergroot.)',
  gen(r){ const s=r.pick([50,100,200]); let l,b; do{ l=r.int(4,16)/(s===50?1:2); b=r.int(3,12)/(s===50?1:2) }while(l<=b); return {s,l,b,c:r.pick(['slaapkamer','klaslokaal','woonkamer','kantine'])} },
  vraag:v=>`Op een plattegrond met schaal 1 : ${v.s} is een ${v.c} ${nl(v.l)} cm lang en ${nl(v.b)} cm breed. Hoeveel m² is ${v.c==='klaslokaal'?'het':'de'} ${v.c} in het echt?`,
  antw:v=>rondaf(v.l*v.s/100*v.b*v.s/100,2), eenheid:m2,
  stappen:v=>[st(`Lengte echt: ${nl(v.l)} × ${v.s} = ${nl(v.l*v.s)} cm = ${nl(v.l*v.s/100)} m`,rondaf(v.l*v.s/100,2)),st(`Breedte echt: ${nl(v.b)} × ${v.s} = ${nl(v.b*v.s)} cm = ${nl(v.b*v.s/100)} m`,rondaf(v.b*v.s/100,2)),st(`Oppervlakte: ${nl(v.l*v.s/100)} × ${nl(v.b*v.s/100)} = ${nl(v.l*v.s*v.b*v.s/10000)} m²`,rondaf(v.l*v.s/100*v.b*v.s/100,2))],
  fouten:v=>[[rondaf(v.l*v.b*v.s/100,2),'Je vergrootte de oppervlakte maar één keer met de schaal. Reken eerst lengte en breedte om.'],[rondaf(v.l*v.b,2),'Dat is de oppervlakte op papier in cm².'],[rondaf(v.l*v.b*v.s*v.s,2),'Dat zijn cm². Reken om naar m².']],
  anders:v=>`Schets de kamer en zet bij elke zijde de echte maat in meters. Daarna reken je lengte × breedte, net als bij elke rechthoek.`
});
// ---------- Verbanden ----------
L({id:'B4.formuleterug',niv:8,dom:'B',sub:'formules',naam:'Terugrekenen met een formule',verwar:['B3.formule'],rm:true,
  uitleg:'Weet je de uitkomst en zoek je het getal dat erin ging? Werk terug: eerst het vaste bedrag eraf, dan delen door het getal dat ervoor staat.',
  gen(r){ const c=r.pick([['taxirit','K','a','km',[2,2.5,3],[3,4,5]],['schaatsbaan','K','u','uur',[3,4,5],[5,7.5,10]],['belbundel','K','m','minuten',[0.1,0.2,0.25],[5,7.5,10]]]); const a=r.pick(c[4]),b=r.pick(c[5]),x=c[0]==='schaatsbaan'?r.int(1,4):r.int(3,30); return {c,a,b,x,K:rondaf(a*x+b,2)} }, // niet 19 uur schaatsen
  vraag:v=>`Voor een ${v.c[0]} geldt <b>${v.c[1]} = ${nl(v.a)}${v.c[2]} + ${nl(v.b)}</b> (${v.c[1]} in euro, ${v.c[2]} in ${v.c[3]}). Iemand betaalt ${eur(v.K)}. Hoeveel ${v.c[3]} was dat?`,
  antw:v=>v.x, eenheid:v=>v.c[3],
  stappen:v=>[st(`${nl(v.a)}${v.c[2]} + ${nl(v.b)} = ${nl(v.K)}`),st(`Vaste bedrag eraf: ${nl(v.K)} − ${nl(v.b)} = ${nl(v.K-v.b)}`,rondaf(v.K-v.b,2)),st(`Delen: ${nl(v.K-v.b)} : ${nl(v.a)} = ${v.x}`,v.x)],
  fouten:v=>[[rondaf(v.K/v.a,2),'Haal eerst het vaste bedrag eraf, daarna pas delen.'],[rondaf(v.K/v.a-v.b,2),'Eerst het vaste bedrag eraf, dan delen. De volgorde is andersom dan bij invullen.'],[rondaf((v.K+v.b)/v.a,2),'Het vaste bedrag moet eraf, niet erbij.']],
  anders:v=>({tekst:'Gebruik een terugrekenschema: wat bij invullen het laatst gebeurt, draai je het eerst om.',tabel:{kop:['Stap','Vooruit','Terug'],rijen:[['1',`× ${nl(v.a)}`,`− ${nl(v.b)}`],['2',`+ ${nl(v.b)}`,`: ${nl(v.a)}`]]}})
});
L({id:'B4.afstandtijd',niv:8,dom:'B',sub:'grafieken',naam:'Afstand-tijdgrafiek lezen',
  uitleg:'In een afstand-tijdgrafiek betekent een horizontaal stuk: stilstaan. Een steil stuk: snel gaan. Lees begin en eind van een stuk af en reken het verschil uit.',
  gen(r){ const s1=r.pick([10,12,15,20]),st1=r.pick([1,2]),p=r.int(1,2),s2=r.pick([10,15,20]); const pts=[[0,0]]; let t=0,d=0; for(let i=0;i<st1;i++){t++;d+=s1;pts.push([t,d])} for(let i=0;i<p;i++){t+=0.5;pts.push([t,d])} for(let i=0;i<2;i++){t++;d+=s2;pts.push([t,d])} return {pts,wat:r.pick(['pauze','afstand','laatste']),s2,st1,p} },
  vraag:v=>v.wat==='pauze'?`De grafiek laat een fietstocht zien. Hoeveel minuten pauze werd er gehouden?`:v.wat==='afstand'?`De grafiek laat een fietstocht zien. Hoeveel km werd er in totaal gefietst?`:`De grafiek laat een fietstocht zien. Hoeveel km werd er na de pauze gefietst?`,
  fig:v=>FIG.grafiek([{punten:v.pts}],{xmax:Math.ceil(v.pts[v.pts.length-1][0]),xs:0.5,ymax:Math.ceil((v.pts[v.pts.length-1][1]+5)/10)*10,ys:10,xl:'tijd (uur)',yl:'afstand (km)'}),
  antw:v=>v.wat==='pauze'?v.p*30:v.wat==='afstand'?v.pts[v.pts.length-1][1]:2*v.s2, eenheid:v=>v.wat==='pauze'?'min':'km',
  stappen:v=>v.wat==='pauze'?[st('Pauze = het horizontale stuk.'),st(`Van ${nl(v.st1)} tot ${nl(v.st1+v.p*0.5)} uur: ${v.p*30} minuten`,v.p*30)]:v.wat==='afstand'?[st('Kijk naar het laatste punt van de grafiek.'),st(`${v.pts[v.pts.length-1][1]} km`,v.pts[v.pts.length-1][1])]:[st(`Na de pauze: van ${v.pts[v.pts.length-1][1]-2*v.s2} km naar ${v.pts[v.pts.length-1][1]} km`),st(`${2*v.s2} km`,2*v.s2)],
  fouten:v=>v.wat==='pauze'?[[v.p*0.5,'Dat is in uren. De vraag is in minuten.'],[v.p*50,'Een half uur is 30 minuten.'],[v.p*60,'Elk hokje is een half uur.']]:v.wat==='afstand'?[[v.pts[v.pts.length-1][0],'Dat is de tijd, niet de afstand.'],[v.pts[v.pts.length-1][1]-2*v.s2,'Dat is de afstand tot de pauze.']]:[[v.pts[v.pts.length-1][1],'Dat is de totale afstand. Haal de afstand vóór de pauze eraf.'],[v.s2,'Dat is maar één uur fietsen.']],
  anders:v=>`Wijs eerst het horizontale stuk aan: daar verandert de afstand niet, dus daar stond de fietser stil. Lees bij elk knikpunt de tijd (onder) en de afstand (links) af.`
});
L({id:'B4.frequentie',niv:8,dom:'B',sub:'statistiek',naam:'Gemiddelde uit een frequentietabel',rm:true,dec:1,
  uitleg:'In een frequentietabel staat hoe vaak elke waarde voorkomt. Gemiddelde = (waarde × aantal, opgeteld) : totaal aantal.',
  gen(r){ let w,f,tot,s; do{ w=[4,5,6,7,8,9]; f=w.map(()=>r.int(0,7)); tot=f.reduce((a,b)=>a+b,0); s=w.reduce((a,x,i)=>a+x*f[i],0) }while(tot<12||Math.round(s/tot*10)!==s/tot*10&&Math.abs(s/tot*10-Math.round(s/tot*10))>1e-9); return {w,f,tot,s} },
  vraag:v=>`In de tabel zie je de cijfers voor een proefwerk in een klas.<div class="vtabel">${vtabelHtml(['Cijfer','Aantal leerlingen'],v.w.map((x,k)=>[x,v.f[k]]))}</div>Wat is het gemiddelde cijfer?`,
  antw:v=>rondaf(v.s/v.tot,1),
  stappen:v=>[st(`Cijfer × aantal: ${v.w.map((x,i)=>`${x}×${v.f[i]}`).join(' + ')} = ${v.s}`,v.s),st(`Aantal leerlingen: ${v.tot}`,v.tot),st(`${v.s} : ${v.tot} = ${nl(v.s/v.tot)}`,rondaf(v.s/v.tot,1))],
  fouten:v=>[[rondaf(v.w.reduce((a,b)=>a+b,0)/v.w.length,1),'Je nam het gemiddelde van de cijfers 4 t/m 9, zonder te kijken hoe vaak ze voorkomen.'],[rondaf(v.s/v.w.length,1),'Deel door het aantal leerlingen, niet door het aantal verschillende cijfers.'],[v.s,'Deel nog door het aantal leerlingen.']],
  anders:v=>`Stel je voor dat alle ${v.tot} cijfers los op een rij staan: ${v.w.map((x,i)=>Array(v.f[i]).fill(x).join(', ')).filter(x=>x).join(', ')}. Tel ze op en deel door ${v.tot}.`
});
// grafiekvorm koppelen aan verhaal
const VORMEN={stijgt:'M10 90 L110 10',daalt:'M10 10 L110 90',sneller:'M10 90 Q90 88 110 10',langzamer:'M10 10 Q20 85 110 88',stoppen:'M10 90 L45 50 L75 50 L110 10',bergop:'M10 90 L60 15 L110 90'};
const mini=d=>`<svg viewBox="0 0 120 100" class="mini"><path d="M10 5 V95 H115" fill="none" stroke="currentColor" stroke-width="2"/><path d="${d}" fill="none" stroke="var(--knop)" stroke-width="4" stroke-linecap="round"/></svg>`;
L({id:'B4.grafiekverhaal',niv:8,dom:'B',sub:'grafieken',naam:'Grafiek bij een verhaal kiezen',
  uitleg:'Kijk naar de vorm: stijgt de grafiek, daalt hij, of loopt hij horizontaal? Gaat het steeds sneller (steiler) of steeds langzamer (vlakker)?',
  gen(r){ return {} },
  koppel:(v,r)=>{ const v4=r.shuffle([['De temperatuur van een kop thee die afkoelt',VORMEN.langzamer],['Je spaargeld als je elke week hetzelfde bedrag erbij doet',VORMEN.stijgt],['Het aantal views van een filmpje dat viraal gaat',VORMEN.sneller],['Een kaars die gelijkmatig opbrandt (lengte)',VORMEN.daalt],['Afstand bij fietsen naar school met een rood stoplicht onderweg',VORMEN.stoppen],['De hoogte van een bal die je omhoog gooit',VORMEN.bergop]]).slice(0,4); return {vraag:'Koppel elk verhaal aan de grafiek die erbij past. (Horizontaal: de tijd.)',paren:v4.map(x=>[x[0],mini(x[1])])} },
  anders:v=>`Lees elk verhaal en vraag jezelf af: wordt het meer of minder? Gaat het steeds sneller (de lijn wordt steiler) of steeds langzamer (de lijn wordt vlakker)? Staat het even stil (horizontaal)?`
});

// ===== Niveau 5 · 2F → 3F · ongeveer 3e klas =====
// ---------- Getallen ----------
L({id:'G5.machten',niv:9,dom:'G',sub:'negatief',naam:'Machten uitrekenen',negatief:true,
  uitleg:'Een macht is herhaald vermenigvuldigen: 2⁵ = 2 × 2 × 2 × 2 × 2 = 32. Let op: (−3)² = 9, maar −3² = −(3 × 3) = −9.',
  gen(r){ const type=r.pick(['gewoon','gewoon','haakjes','zonder']); const a=type==='gewoon'?r.pick([2,3,4,5,10]):r.int(2,9); const n=type==='gewoon'?(a===10?r.int(3,6):a===2?r.int(4,8):r.int(2,4)):2; return {type,a,n} },
  vraag:v=>`Reken uit: <b>${v.type==='haakjes'?`(−${v.a})`:v.type==='zonder'?`−${v.a}`:v.a}<sup>${v.n}</sup></b>`,
  antw:v=>v.type==='zonder'?-(v.a**v.n):v.type==='haakjes'?(-v.a)**v.n:v.a**v.n,
  stappen:v=>v.type==='gewoon'?[st(`${Array(v.n).fill(v.a).join(' × ')}`),st(`= ${nl(v.a**v.n)}`,v.a**v.n)]:v.type==='haakjes'?[st(`(−${v.a}) × (−${v.a})`),st(`min × min = plus: ${v.a**2}`,v.a**2)]:[st(`Eerst de macht: ${v.a}² = ${v.a**2}`,v.a**2),st(`Dan het minteken ervoor: −${v.a**2}`,-(v.a**2))],
  fouten:v=>v.type==='gewoon'?[[v.a*v.n,`${v.a}<sup>${v.n}</sup> is niet ${v.a} × ${v.n}, maar ${v.n} keer ${v.a} met zichzelf vermenigvuldigen.`],[v.n**v.a,'Je hebt grondtal en exponent omgedraaid.'],[v.a**(v.n-1),'Tel hoe vaak je '+v.a+' opschrijft: '+v.n+' keer.']]:v.type==='haakjes'?[[-(v.a**2),'De haakjes horen erbij: (−'+v.a+') × (−'+v.a+') is positief.'],[-2*v.a,'Het is (−'+v.a+') keer zichzelf, niet keer 2.']]:[[v.a**2,'Zonder haakjes hoort het minteken niet bij de macht. Eerst '+v.a+'², dan min.'],[-2*v.a,'Het is '+v.a+' keer '+v.a+', niet keer 2.']],
  anders:v=>`Schrijf de macht helemaal uit als vermenigvuldiging. ${v.type!=='gewoon'?'Kijk goed of het minteken binnen of buiten de haakjes staat: alleen wat tussen de haakjes staat wordt gekwadrateerd.':''}`
});
L({id:'G5.breukdelen',niv:9,dom:'G',sub:'breuken',naam:'Delen door een breuk',dec:2,
  uitleg:'Delen door een breuk = hoe vaak past die breuk erin? 3 : ¼ = 12, want in elke 1 passen 4 kwartjes. Rekenregel: delen door een breuk is vermenigvuldigen met het omgekeerde.',
  gen(r){ const [t,n]=r.pick([[1,4],[1,3],[1,2],[3,4],[2,3],[1,5],[1,8],[3,8]]); let a; do{ a=r.pick([2,3,4,5,6,9,12,1.5,2.5]) }while(Math.abs((a*n/t)-Math.round(a*n/t))>1e-9); return {t,n,a,c:r.pick([['liter limonade','glazen van','liter'],['kg chips','zakjes van','kg'],['uur','filmpjes van','uur'],['meter lint','stukjes van','meter']])} },
  vraag:v=>`Je hebt ${nl(v.a)} ${v.c[0]}. Hoeveel ${v.c[1]} ${breuk(v.t,v.n)} ${v.c[2]} kun je ervan maken?`,
  antw:v=>rondaf(v.a*v.n/v.t,2),
  stappen:v=>[st(`In 1 ${v.c[2]} past ${breuk(v.t,v.n)} precies ${nl(v.n/v.t)} keer`,rondaf(v.n/v.t,4)),st(`In ${nl(v.a)}: ${nl(v.a)} × ${nl(v.n/v.t)} = ${nl(v.a*v.n/v.t)}`,rondaf(v.a*v.n/v.t,2))],
  fouten:v=>[[rondaf(v.a*v.t/v.n,3),'Je vermenigvuldigde met de breuk. Dan krijg je minder, maar je moet tellen hoe vaak het erin past.'],[rondaf(v.a/v.n,3),'Kijk hoe vaak '+fr(v.t/v.n)+' in 1 past.'],[rondaf(v.a*v.n,2),v.t===1?'':'Let ook op de teller van de breuk.']].filter(x=>x[1]),
  anders:v=>({tekst:`Teken ${Math.ceil(v.a)} stroken en verdeel elke strook in stukjes van ${fr(v.t/v.n)}. Tel de stukjes.`,svg:FIG.strook(v.n,v.n,`1 geheel = ${nl(v.n/v.t)} stukjes van ${fr(v.t/v.n)}`)})
});
L({id:'G5.schatten',niv:9,dom:'G',sub:'getalbegrip',naam:'Schatten en ordegrootte',
  uitleg:'Rond de getallen af op één cijfer (plus nullen) en reken daarmee. 398 × 52 ≈ 400 × 50 = 20 000.',
  gen(r){ const a=r.int(2,9)*10**r.int(1,3)+r.int(-9,9),b=r.int(2,9)*10**r.int(1,2)+r.int(-4,4); return {a,b,op:r.pick(['×',':'])} },
  vraag:v=>v.op==='×'?`Welke schatting past het best bij <b>${nl(v.a)} × ${nl(v.b)}</b>?`:`Welke schatting past het best bij <b>${nl(v.a*v.b)} : ${nl(v.b)}</b>?`,
  opties:v=>{ const x=v.op==='×'?v.a*v.b:v.a; const o=10**Math.floor(Math.log10(x)); const k=Math.round(x/o); const g=k*o; return [[nl(g),true],[nl(g/10),false,'Tel de nullen: je zit een factor 10 te laag.'],[nl(g*10),false,'Tel de nullen: je zit een factor 10 te hoog.'],[nl(g*100),false,'Dit is veel te groot. Rond af en tel de nullen.']] },
  stappen:v=>{ const rd=n=>{const o=10**Math.floor(Math.log10(n));return Math.round(n/o)*o}; const x=v.op==='×'?v.a*v.b:v.a; const o=10**Math.floor(Math.log10(x)); const g=Math.round(x/o)*o; return v.op==='×'?[st(`${nl(v.a)} ≈ ${nl(rd(v.a))} en ${nl(v.b)} ≈ ${nl(rd(v.b))}`),st(`${nl(rd(v.a))} × ${nl(rd(v.b))} = ${nl(rd(v.a)*rd(v.b))}: vermenigvuldig de cijfers en tel de nullen.`),st(`De optie die daar het dichtst bij ligt: ${nl(g)}`,g)]:[st(`${nl(v.a*v.b)} : ${nl(v.b)}: hoe vaak past ${nl(v.b)} erin?`),st(`${nl(v.b)} × ${nl(g)} ≈ ${nl(v.b*g)}, dat komt in de buurt. Schatting: ${nl(g)}`,g)] },
  anders:v=>`Schrijf de afgeronde getallen als "cijfer met nullen". Vermenigvuldig de cijfers en zet alle nullen erachter. Zo zie je meteen of het om honderden, duizenden of miljoenen gaat.`
});
L({id:'G5.wortel',niv:9,dom:'G',sub:'negatief',naam:'Wortels: tussen welke getallen?',
  uitleg:'√49 = 7 want 7 × 7 = 49. Ligt een getal tussen twee kwadraten, dan ligt de wortel tussen de twee bijbehorende gehele getallen. √50 ligt tussen 7 en 8.',
  gen(r){ const type=r.pick(['exact','tussen']); const a=r.int(4,20); return {type,a,x:type==='exact'?a*a:a*a+r.int(1,2*a)} },
  vraag:v=>v.type==='exact'?`Reken uit: √${v.x}`:`√${v.x} ligt tussen twee hele getallen. Wat is het kleinste van die twee?`,
  antw:v=>v.a,
  stappen:v=>v.type==='exact'?[st(`Welk getal keer zichzelf is ${v.x}?`),st(`${v.a} × ${v.a} = ${v.x}, dus √${v.x} = ${v.a}`,v.a)]:[st(`${v.a}² = ${v.a*v.a} en ${v.a+1}² = ${(v.a+1)**2}`,v.a*v.a),st(`${v.x} ligt ertussen, dus √${v.x} ligt tussen ${v.a} en ${v.a+1}`,v.a)],
  fouten:v=>[[v.x/2,'Wortel trekken is niet delen door 2.'],[v.a+1,v.type==='tussen'?'Dat is het grootste getal. De vraag is het kleinste.':'Controleer: '+(v.a+1)+' × '+(v.a+1)+' = '+(v.a+1)**2+'.'],[v.a-1,'Controleer: '+(v.a-1)+' × '+(v.a-1)+' = '+(v.a-1)**2+'.']],
  anders:v=>`Maak een rijtje kwadraten: ${[v.a-1,v.a,v.a+1].map(x=>`${x}² = ${x*x}`).join(', ')}. Waar past ${v.x}?`
});
// ---------- Verhoudingen ----------
L({id:'V5.tweekortingen',niv:9,dom:'V',sub:'pverandering',naam:'Twee procentuele veranderingen na elkaar',rm:true,verwar:['V5.groeifactor'],
  uitleg:'Twee kortingen na elkaar mag je niet optellen: de tweede korting gaat over de al verlaagde prijs. Vermenigvuldig de factoren: 20% en daarna 10% korting = 0,8 × 0,9 = 0,72, dus 28% korting.',
  gen(r){ const k1=r.pick([10,20,25,30,40,50]),k2=r.pick([10,20,25]); let p; do{ p=r.pick([40,60,80,100,120,150,200,250]) }while((p*(100-k1)*(100-k2))%10000!==0&&(p*(100-k1)*(100-k2))%1000!==0); return {k1,k2,p,wat:r.pick(['prijs','procent']),d:r.pick(['jas','sneakers','koptelefoon','tablet'])} },
  vraag:v=>v.wat==='prijs'?`In de uitverkoop krijg je op een ${v.d} van ${eur(v.p)} eerst ${v.k1}% korting. Aan de kassa krijg je nog eens ${v.k2}% extra korting op de nieuwe prijs. Wat betaal je?`:`Een winkel geeft eerst ${v.k1}% korting en daarna nog ${v.k2}% extra korting op de nieuwe prijs. Hoeveel procent korting is dat in totaal?`,
  antw:v=>v.wat==='prijs'?rondaf(v.p*(100-v.k1)*(100-v.k2)/10000,2):rondaf(100-(100-v.k1)*(100-v.k2)/100,2), eenheid:v=>v.wat==='prijs'?'€':'%',
  stappen:v=>{ const f=(100-v.k1)*(100-v.k2)/10000; return v.wat==='prijs'?[st(`Na ${v.k1}%: ${nl((100-v.k1)/100)} × ${v.p} = ${nl(v.p*(100-v.k1)/100)}`,rondaf(v.p*(100-v.k1)/100,2)),st(`Na ${v.k2}%: ${nl((100-v.k2)/100)} × ${nl(v.p*(100-v.k1)/100)} = ${eur(v.p*f)}`,rondaf(v.p*f,2))]:[st(`Factoren: ${nl((100-v.k1)/100)} × ${nl((100-v.k2)/100)} = ${nl(f)}`,f),st(`Je betaalt ${nl(f*100)}%, dus ${nl(100-f*100)}% korting`,rondaf(100-f*100,2))] },
  fouten:v=>v.wat==='prijs'?[[rondaf(v.p*(100-v.k1-v.k2)/100,2),'Je telde de kortingen op. De tweede korting gaat over de al verlaagde prijs.'],[rondaf(v.p*(100-v.k1)/100,2),'Je vergat de tweede korting.']]:[[v.k1+v.k2,'Je telde de percentages op. De tweede korting gaat over een lager bedrag, dus het is minder.'],[rondaf((100-v.k1)*(100-v.k2)/100,2),'Dat is wat je nog betaalt. De vraag is de korting.']],
  anders:v=>({tekst:'Reken met een voorbeeldprijs van € 100. Na de eerste korting is het € '+(100-v.k1)+'. Daarvan gaat nog '+v.k2+'% af.',svg:FIG.balk([{w:(100-v.k1)*(100-v.k2)/100,label:'betaal',k:'a'},{w:(100-v.k1)*v.k2/100,label:v.k2+'%',k:'b'},{w:v.k1,label:v.k1+'%',k:'zacht'}],'€ 100')}),
  sab:v=>({intro:`Eerst ${v.k1}% korting, daarna nog ${v.k2}% extra op de nieuwe prijs. Een ${v.d} kost ${eur(v.p)}. Noor rekent het uit.`,stappen:[`Er gaat ${v.k1}% en ${v.k2}% af.`,`Samen is dat ${v.k1} + ${v.k2} = ${v.k1+v.k2}% korting.`,`Je betaalt ${100-v.k1-v.k2}% van ${v.p}.`,`Antwoord: ${eur(v.p*(100-v.k1-v.k2)/100)}`],fout:1,juist:rondaf(v.p*(100-v.k1)*(100-v.k2)/10000,2),check:rondaf(v.p*(100-v.k1-v.k2)/100,2),eenheid:'€',vraag:'Wat betaal je echt?',uitleg:'De tweede korting gaat over de al verlaagde prijs. Kortingen na elkaar mag je niet optellen: vermenigvuldig de factoren.',goed:[`${nl((100-v.k1)/100)} × ${nl((100-v.k2)/100)} = ${nl((100-v.k1)*(100-v.k2)/10000)}`,`${nl((100-v.k1)*(100-v.k2)/10000)} × ${v.p} = ${eur(v.p*(100-v.k1)*(100-v.k2)/10000)}`]})
});
L({id:'V5.groeifactor',niv:9,dom:'V',sub:'groei',naam:'Groeifactor bij een percentage',dec:3,verwar:['V5.tweekortingen'],
  uitleg:'Groeifactor = het nieuwe percentage gedeeld door 100. 5% erbij: 105% → 1,05. 12% eraf: 88% → 0,88.',
  gen(r){ const p=r.pick([2,3,4,5,8,10,12,15,20,25,30,40,1.5,2.5]); return {p,omhoog:r.ja(),naar:r.pick(['factor','factor','procent'])} },
  vraag:v=>v.naar==='factor'?`Iets ${v.omhoog?'neemt':'neemt'} met ${nl(v.p)}% ${v.omhoog?'toe':'af'}. Wat is de groeifactor?`:`De groeifactor is ${nl(v.omhoog?1+v.p/100:1-v.p/100)}. Met hoeveel procent neemt het ${v.omhoog?'toe':'af'}?`,
  antw:v=>v.naar==='factor'?rondaf(v.omhoog?1+v.p/100:1-v.p/100,4):v.p, eenheid:v=>v.naar==='factor'?'':'%',
  stappen:v=>v.naar==='factor'?[st(`Nieuw = 100% ${v.omhoog?'+':'−'} ${nl(v.p)}% = ${nl(v.omhoog?100+v.p:100-v.p)}%`,v.omhoog?100+v.p:100-v.p),st(`Delen door 100: ${nl(v.omhoog?1+v.p/100:1-v.p/100)}`,rondaf(v.omhoog?1+v.p/100:1-v.p/100,4))]:[st(`${nl(v.omhoog?1+v.p/100:1-v.p/100)} = ${nl(v.omhoog?100+v.p:100-v.p)}%`,v.omhoog?100+v.p:100-v.p),st(`Verschil met 100%: ${nl(v.p)}%`,v.p)],
  fouten:v=>v.naar==='factor'?[[rondaf(v.p/100,4),'Dat is alleen de verandering. De groeifactor is het hele nieuwe deel: 100% '+(v.omhoog?'+':'−')+' '+nl(v.p)+'%.'],[rondaf(1+v.p/10,3),'Let op de plaats van de komma: '+nl(v.p)+'% = '+nl(v.p/100)+'.'],[rondaf(v.omhoog?1-v.p/100:1+v.p/100,4),'Bij '+(v.omhoog?'een toename':'een afname')+' is de groeifactor '+(v.omhoog?'groter':'kleiner')+' dan 1.']]:[[rondaf(v.omhoog?100+v.p:100-v.p,2),'Dat is het nieuwe percentage. De vraag is de verandering.'],[rondaf(v.p/100,4),'Vergeet niet keer 100 voor procent.']],
  anders:v=>({tekst:'Een groeifactor zegt hoeveel keer zo groot het wordt. Kijk naar de balk: 100% wordt '+(v.omhoog?100+v.p:100-v.p)+'%.',svg:FIG.balk([{w:100,label:'100%',k:'b'},...(v.omhoog?[{w:v.p,label:'+'+nl(v.p)+'%',k:'a'}]:[])],v.omhoog?nl(100+v.p)+'% = × '+nl(1+v.p/100):'')}),
  koppel:(v,r)=>({vraag:'Koppel elke verandering aan de juiste groeifactor.',paren:r.shuffle([['5% erbij','1,05'],['5% eraf','0,95'],['50% erbij','1,5'],['15% eraf','0,85'],['100% erbij','2'],['0,5% erbij','1,005']]).slice(0,4)})
});
L({id:'V5.mengverhouding',niv:9,dom:'V',sub:'vtabel',naam:'Mengverhoudingen',verwar:['V4.recept'],dec:3,
  uitleg:'Bij een mengverhouding 1 : 6 bestaat het geheel uit 1 + 6 = 7 delen. Reken uit hoe groot 1 deel is.',
  gen(r){ let a,b,tot; do{ a=r.int(1,3); b=r.int(3,9); tot=r.pick([0.7,1,1.2,1.4,1.5,2,2.4,2.8,3.5]) }while(ggd(a,b)>1||Math.abs(tot*1000/(a+b)-Math.round(tot*1000/(a+b)))>1e-9); return {a,b,tot,c:r.pick([['siroop','water','liter limonade'],['wasmiddel','water','liter sop'],['verf','verdunner','liter mengsel'],['vruchtensap','bruiswater','liter frisdrank']])} },
  vraag:v=>`Je maakt ${nl(v.tot)} ${v.c[2]} met ${v.c[0]} en ${v.c[1]} in de verhouding ${v.a} : ${v.b}. Hoeveel ml ${v.c[0]} heb je nodig?`,
  antw:v=>rondaf(v.tot*1000*v.a/(v.a+v.b),2), eenheid:'ml',
  stappen:v=>[st(`Aantal delen: ${v.a} + ${v.b} = ${v.a+v.b}`,v.a+v.b),st(`1 deel: ${nl(v.tot*1000)} ml : ${v.a+v.b} = ${nl(v.tot*1000/(v.a+v.b))} ml`,rondaf(v.tot*1000/(v.a+v.b),3)),st(`${v.c[0]}: ${v.a} × ${nl(v.tot*1000/(v.a+v.b))} = ${nl(v.tot*1000*v.a/(v.a+v.b))} ml`,rondaf(v.tot*1000*v.a/(v.a+v.b),2))],
  fouten:v=>[[rondaf(v.tot*1000*v.a/v.b,2),`Bij ${v.a} : ${v.b} is ${v.c[0]} ${v.a} van de ${v.a+v.b} delen, niet ${v.a} van de ${v.b}.`],[rondaf(v.tot*1000*v.b/(v.a+v.b),2),'Dat is de hoeveelheid '+v.c[1]+'.'],[rondaf(v.tot*v.a/(v.a+v.b),4),'Dat is in liter. De vraag is in ml.']],
  anders:v=>({tekst:'Teken een strook met alle delen.',svg:FIG.balk(Array.from({length:v.a+v.b},(_,i)=>({w:1,label:'',k:i<v.a?'a':'b'})),`${nl(v.tot*1000)} ml = ${v.a+v.b} delen`)}),
  tabel:v=>({kop:['Delen','ml'],rijen:[[v.a+v.b,v.tot*1000],[1,rondaf(v.tot*1000/(v.a+v.b),3)],[v.a,rondaf(v.tot*1000*v.a/(v.a+v.b),2)]],leeg:[[1,1],[2,1]]})
});
L({id:'V5.procentvan',niv:9,dom:'V',sub:'procent',naam:'Procent van procent: deel van een deel',rm:true,
  uitleg:'Een percentage van een percentage: vermenigvuldig de kommagetallen. 40% van de 60% = 0,4 × 0,6 = 0,24 = 24% van het geheel.',
  gen(r){ const p1=r.pick([40,50,60,75,80]),p2=r.pick([20,25,30,40,50,60]); const n=r.pick([400,500,800,1000,1200,2000]); return {p1,p2,n,wat:r.pick(['aantal','procent'])} },
  vraag:v=>v.wat==='aantal'?`Op een school zitten ${nl(v.n)} leerlingen. ${v.p1}% sport bij een club. Van die sporters doet ${v.p2}% aan voetbal. Hoeveel leerlingen voetballen bij een club?`:`Van alle leerlingen sport ${v.p1}% bij een club. Van die sporters doet ${v.p2}% aan voetbal. Hoeveel procent van alle leerlingen voetbalt bij een club?`,
  antw:v=>v.wat==='aantal'?v.n*v.p1*v.p2/10000:v.p1*v.p2/100, eenheid:v=>v.wat==='aantal'?'':'%',
  stappen:v=>v.wat==='aantal'?[st(`Sporters: ${nl(v.p1/100)} × ${nl(v.n)} = ${nl(v.n*v.p1/100)}`,v.n*v.p1/100),st(`Voetballers: ${nl(v.p2/100)} × ${nl(v.n*v.p1/100)} = ${nl(v.n*v.p1*v.p2/10000)}`,v.n*v.p1*v.p2/10000)]:[st(`${nl(v.p1/100)} × ${nl(v.p2/100)} = ${nl(v.p1*v.p2/10000)}`,v.p1*v.p2/10000),st(`= ${nl(v.p1*v.p2/100)}%`,v.p1*v.p2/100)],
  fouten:v=>v.wat==='aantal'?[[v.n*v.p2/100,'Het percentage voetballers gaat over de sporters, niet over alle leerlingen.'],[v.n*(v.p1-v.p2)/100,'Je trok de percentages af.']]:[[v.p2,'Dat percentage gaat over de sporters, niet over alle leerlingen.'],[v.p1+v.p2>100?v.p1-v.p2:v.p1+v.p2,'Percentages van verschillende gehelen mag je niet optellen of aftrekken.']],
  anders:v=>({tekst:'Stel je 100 leerlingen voor. '+v.p1+' sporten. Van die '+v.p1+' voetbalt '+v.p2+'%: dat zijn '+nl(v.p1*v.p2/100)+' leerlingen van de 100.',svg:FIG.balk([{w:v.p1*v.p2/100,label:'voetbal',k:'a'},{w:v.p1-v.p1*v.p2/100,label:'andere sport',k:'b'},{w:100-v.p1,label:'geen club',k:'zacht'}],'alle leerlingen = 100%')})
});
// ---------- Meten en meetkunde ----------
L({id:'M5.kmums',niv:9,dom:'M',sub:'eenheden',naam:'Snelheid omrekenen: km/u en m/s',rm:true,dec:2,
  uitleg:'1 m/s = 3,6 km/u (in een uur zitten 3600 seconden: 3600 m = 3,6 km). Van m/s naar km/u: keer 3,6. Van km/u naar m/s: delen door 3,6.',
  gen(r){ const naarKmu=r.ja(); const [c,ms]=r.pick([['Een sprinter loopt',r.pick([7.5,10])],['Een wielrenner rijdt',r.pick([10,12.5])],['Een scooter rijdt',r.pick([7.5,12.5])],['Een windvlaag waait',r.pick([15,20,25])],['Een trein rijdt',r.pick([25,30,40])],['Een wandelaar loopt',r.pick([1.25,1.5])]]); return {naarKmu,ms,kmu:rondaf(ms*3.6,2),c} }, // snelheid past bij wie of wat er beweegt
  vraag:v=>v.naarKmu?`${v.c} ${nl(v.ms)} m/s. Hoeveel km/u is dat?`:`${v.c} ${nl(v.kmu)} km/u. Hoeveel m/s is dat?`,
  antw:v=>v.naarKmu?v.kmu:v.ms, eenheid:v=>v.naarKmu?'km/u':'m/s',
  stappen:v=>v.naarKmu?[st(`In 1 uur (3600 s): ${nl(v.ms)} × 3600 = ${nl(v.ms*3600)} m`,v.ms*3600),st(`${nl(v.ms*3600)} m = ${nl(v.kmu)} km, dus ${nl(v.kmu)} km/u`,v.kmu)]:[st(`${nl(v.kmu)} km/u = ${nl(v.kmu*1000)} m per 3600 s`,v.kmu*1000),st(`${nl(v.kmu*1000)} : 3600 = ${nl(v.ms)} m/s`,v.ms)],
  fouten:v=>v.naarKmu?[[rondaf(v.ms/3.6,2),'Je deelde. Van m/s naar km/u is keer 3,6 (km/u is het grotere getal).'],[rondaf(v.ms*60,2),'Er zitten 3600 seconden in een uur, en 1000 m in een km.'],[rondaf(v.ms*3600,2),'Dat zijn meters per uur. Reken om naar km.']]:[[rondaf(v.kmu*3.6,2),'Je vermenigvuldigde. Van km/u naar m/s deel je door 3,6.'],[rondaf(v.kmu/60,2),'Er zitten 3600 seconden in een uur, en 1000 m in een km.'],[rondaf(v.kmu*1000,2),'Dat zijn meters per uur.']],
  anders:v=>({tekst:'Verhoudingstabel van meters per seconde naar per uur:',tabel:{kop:['Tijd','Afstand'],rijen:[['1 s',nl(v.ms)+' m'],['3600 s',nl(v.ms*3600)+' m'],['1 uur',nl(v.kmu)+' km']]}})
});
L({id:'M5.cilinder',niv:9,dom:'M',sub:'inhoud',naam:'Inhoud van een cilinder',rm:true,dec:1,tol:v=>Math.max(.06,Math.PI*v.r*v.r*v.h/1000*.0015),
  uitleg:'Inhoud cilinder = oppervlakte grondvlak × hoogte = π × r × r × h. In cm krijg je cm³; 1000 cm³ = 1 liter.',
  gen(r){ const [c,rs,hs]=r.pick([['Een blik',[3,4,5],[10,12,15]],['Een regenton',[25,30],[80,90,100]],['Een vaas',[5,6,8],[20,25,30]],['Een emmer',[12,15],[25,30]],['Een drinkfles',[3,4],[20,25]]]); return {r:r.pick(rs),h:r.pick(hs),c} }, // realistische maten
  vraag:v=>`${v.c} is een cilinder met een straal van ${v.r} cm en een hoogte van ${v.h} cm. Hoeveel liter past erin? Rond af op 1 decimaal.`,
  antw:v=>rondaf(Math.PI*v.r*v.r*v.h/1000,1), eenheid:'liter',
  stappen:v=>[st(`Grondvlak: π × ${v.r} × ${v.r} ≈ ${nl(rondaf(Math.PI*v.r*v.r,2))} cm²`,rondaf(Math.PI*v.r*v.r,2)),st(`Inhoud: ${nl(rondaf(Math.PI*v.r*v.r,2))} × ${v.h} ≈ ${nl(rondaf(Math.PI*v.r*v.r*v.h,0))} cm³`,rondaf(Math.PI*v.r*v.r*v.h,0)),st(`: 1000 ≈ ${nl(rondaf(Math.PI*v.r*v.r*v.h/1000,1))} liter`,rondaf(Math.PI*v.r*v.r*v.h/1000,1))],
  fouten:v=>[[rondaf(Math.PI*4*v.r*v.r*v.h/1000,1),'Je gebruikte de diameter in plaats van de straal.'],[rondaf(Math.PI*v.r*v.r*v.h,1),'Dat zijn cm³. 1 liter = 1000 cm³.'],[rondaf(2*Math.PI*v.r*v.h/1000,1),'Je gebruikte de omtrek in plaats van de oppervlakte van het grondvlak.']],
  anders:v=>`Een cilinder is een stapel dunne cirkels. Eén laagje van 1 cm hoog is π × ${v.r}² ≈ ${nl(rondaf(Math.PI*v.r*v.r,1))} cm³. Er liggen ${v.h} laagjes op elkaar.`
});
L({id:'M5.gemsnelheid',niv:9,dom:'M',sub:'tijd',naam:'Gemiddelde snelheid over een hele rit',rm:true,dec:1,
  uitleg:'Gemiddelde snelheid = totale afstand : totale tijd. Je mag de twee snelheden niet zomaar middelen als de tijden verschillen.',
  gen(r){ let s1,t1,s2,t2,gem; do{ s1=r.pick([10,12,15,18,20,24,30]); t1=r.pick([0.5,1,1.5,2]); s2=r.pick([4,5,6,8,10]); t2=r.pick([0.5,1,1.5]); gem=(s1*t1+s2*t2)/(t1+t2) }while(Math.abs(gem*10-Math.round(gem*10))>1e-9||(s1+s2)/2===gem); return {s1,t1,s2,t2} },
  vraag:v=>`Bij een triatlontraining fiets je ${nl(v.t1)} uur met ${v.s1} km/u en daarna loop je ${nl(v.t2)} uur met ${v.s2} km/u. Wat is je gemiddelde snelheid over de hele training?`,
  antw:v=>rondaf((v.s1*v.t1+v.s2*v.t2)/(v.t1+v.t2),1), eenheid:'km/u',
  stappen:v=>[st(`Afstand: ${v.s1} × ${nl(v.t1)} + ${v.s2} × ${nl(v.t2)} = ${nl(v.s1*v.t1+v.s2*v.t2)} km`,v.s1*v.t1+v.s2*v.t2),st(`Tijd: ${nl(v.t1)} + ${nl(v.t2)} = ${nl(v.t1+v.t2)} uur`,v.t1+v.t2),st(`${nl(v.s1*v.t1+v.s2*v.t2)} : ${nl(v.t1+v.t2)} = ${nl((v.s1*v.t1+v.s2*v.t2)/(v.t1+v.t2))} km/u`,rondaf((v.s1*v.t1+v.s2*v.t2)/(v.t1+v.t2),1))],
  fouten:v=>[[(v.s1+v.s2)/2,'Je nam het gemiddelde van de twee snelheden. Maar je was niet even lang met elke snelheid bezig.'],[v.s1*v.t1+v.s2*v.t2,'Dat is de totale afstand. Deel nog door de totale tijd.'],[rondaf((v.s1*v.t1+v.s2*v.t2)/2,1),'Deel door de totale tijd, niet door 2.']],
  anders:v=>`Maak er één rit van: hoe ver ben je in totaal gekomen, en hoe lang was je onderweg? Dan is het gewoon afstand : tijd.`,
  sab:v=>({intro:`Je fietst ${nl(v.t1)} uur met ${v.s1} km/u en loopt daarna ${nl(v.t2)} uur met ${v.s2} km/u. Yara rekent de gemiddelde snelheid uit.`,stappen:[`Snelheid 1 is ${v.s1} km/u, snelheid 2 is ${v.s2} km/u.`,`Gemiddeld: (${v.s1} + ${v.s2}) : 2 = ${nl((v.s1+v.s2)/2)} km/u.`,`Antwoord: ${nl((v.s1+v.s2)/2)} km/u.`],fout:1,juist:rondaf((v.s1*v.t1+v.s2*v.t2)/(v.t1+v.t2),1),check:(v.s1+v.s2)/2,eenheid:'km/u',vraag:'Wat is de gemiddelde snelheid echt?',uitleg:'Je mag snelheden alleen zo middelen als je even lang met elke snelheid bezig was. Gebruik totale afstand : totale tijd.',goed:[`Afstand ${nl(v.s1*v.t1+v.s2*v.t2)} km`,`Tijd ${nl(v.t1+v.t2)} uur`,`${nl(rondaf((v.s1*v.t1+v.s2*v.t2)/(v.t1+v.t2),1))} km/u`]})
});
L({id:'M5.vergroten',niv:9,dom:'M',sub:'meetkunde',naam:'Vergroten: wat gebeurt er met de oppervlakte?',
  uitleg:'Worden alle lengtes k keer zo groot, dan wordt de oppervlakte k × k keer zo groot. Twee keer zo lang en twee keer zo breed = vier keer zo veel oppervlakte.',
  gen(r){ const k=r.pick([2,3,4,5,1.5,0.5]); const l=r.pick([10,12,20,30]),b=r.pick([8,10,15,20]); return {k,l,b,c:r.pick(['Een foto','Een poster','Een tekening','Een tegel'])} },
  vraag:v=>`${v.c} van ${v.l} cm bij ${v.b} cm wordt ${v.k<1?'verkleind':'vergroot'} tot ${nl(v.l*v.k)} cm bij ${nl(v.b*v.k)} cm. Hoeveel keer zo groot wordt de oppervlakte?`,
  antw:v=>rondaf(v.k*v.k,4),
  stappen:v=>[st(`Lengtes: ${nl(v.k)} keer zo groot`,v.k),st(`Oppervlakte: ${nl(v.k)} × ${nl(v.k)} = ${nl(v.k*v.k)} keer zo groot`,rondaf(v.k*v.k,4)),st(`Controle: ${v.l*v.b} cm² → ${nl(v.l*v.k*v.b*v.k)} cm²`)],
  fouten:v=>[[v.k,'De lengte en de breedte worden allebei '+nl(v.k)+' keer zo groot. De oppervlakte dus '+nl(v.k)+' × '+nl(v.k)+'.'],[2*v.k,'Je moet de factoren vermenigvuldigen, niet optellen.'],[rondaf(v.k**3,4),'Keer 3 is voor inhoud. Oppervlakte heeft twee richtingen.']],
  anders:v=>({tekst:`Teken het: bij een vergroting met factor ${nl(v.k)} passen er ${nl(v.k)} × ${nl(v.k)} kopieën van de oude figuur in de nieuwe.`,svg:v.k===2?FIG.strook(4,4,'2 × 2 = 4 kopieën'):''})
});
// ---------- Verbanden ----------
L({id:'B5.tabelformule',niv:9,dom:'B',sub:'formules',naam:'Van tabel naar formule',
  uitleg:'Bij een vaste toename per stap: het startgetal (bij 0) is het vaste deel en de toename per stap staat voor de letter. y = toename × x + startgetal.',
  gen(r){ const a=r.pick([2,3,4,5,6,1.5,2.5]),b=r.int(2,25),n=r.pick([12,15,20,25,30]); return {a,b,n,c:r.pick([['Aantal weken','Bedrag op rekening (€)'],['Aantal uur','Kosten (€)'],['Aantal dagen','Hoogte plant (cm)']])} },
  vraag:v=>`In de tabel zie je een vaste toename.<div class="vtabel">${vtabelHtml([v.c[0],v.c[1]],[0,1,2,3,4].map(x=>[x,rondaf(v.a*x+v.b,2)]))}</div>Welke waarde hoort bij ${v.n}?`,
  antw:v=>rondaf(v.a*v.n+v.b,2),
  stappen:v=>[st(`Startgetal (bij 0): ${v.b}`,v.b),st(`Toename per stap: ${nl(v.a)}`,v.a),st(`Formule: y = ${nl(v.a)}x + ${v.b}`),st(`Bij ${v.n}: ${nl(v.a)} × ${v.n} + ${v.b} = ${nl(v.a*v.n+v.b)}`,rondaf(v.a*v.n+v.b,2))],
  fouten:v=>[[rondaf(v.a*v.n,2),'Je bent het startgetal vergeten.'],[rondaf((v.a+v.b)*v.n,2),'De waarde bij 1 is niet de toename per stap. Kijk naar het verschil tussen twee kolommen.'],[rondaf(v.a*(v.n-1)+v.b,2),'Tel de stappen vanaf 0.']],
  anders:v=>`Kijk naar het verschil tussen twee kolommen naast elkaar: steeds ${nl(v.a)}. Vanaf ${v.b} komt er ${v.n} keer ${nl(v.a)} bij.`,
  v3:v=>({vraag:`Een tabel begint bij ${v.b} en neemt per stap ${nl(v.a)} toe. Leg uit hoe je de formule opstelt.`,
    goed:`Bij 0 is het ${v.b}, dat is het vaste deel. Per stap komt er ${nl(v.a)} bij. Dus y = ${nl(v.a)}x + ${v.b}.`,
    bijna:`Per stap komt er ${nl(v.a)} bij, dus y = ${nl(v.a)}x.`,
    fout:`Bij 1 is het ${nl(v.a+v.b)}, dus y = ${nl(v.a+v.b)}x.`,
    kijkwijzer:['Is het startgetal (bij 0) gebruikt?','Is de toename per stap uit de verschillen gehaald?','Klopt de formule als je een waarde uit de tabel invult?']})
});
L({id:'B5.helling',niv:9,dom:'B',sub:'grafieken',naam:'Helling uit een grafiek: hoeveel per stap?',rm:true,dec:2,
  uitleg:'De helling is hoeveel de grafiek stijgt per stap naar rechts: (verschil verticaal) : (verschil horizontaal). Kies twee punten die precies op het rooster liggen.',
  gen(r){ const a=r.pick([0.5,1.5,2,2.5,3,4,5]),b=r.pick([0,5,10,15,20]); return {a,b,c:r.pick([['aantal km','kosten (€)','euro per km'],['aantal minuten','liter water','liter per minuut'],['aantal weken','gespaard (€)','euro per week']])} },
  vraag:v=>`Hoeveel ${v.c[2]} komt erbij volgens de grafiek?`,
  fig:v=>FIG.grafiek([{punten:[[0,v.b],[10,v.b+10*v.a]]}],{xmax:10,xs:2,ymax:Math.ceil((v.b+10*v.a)/10)*10,ys:Math.ceil((v.b+10*v.a)/50)*5||5,xl:v.c[0],yl:v.c[1]}),
  antw:v=>v.a,
  stappen:v=>[st(`Punt 1: (0, ${v.b}); punt 2: (10, ${nl(v.b+10*v.a)})`),st(`Verticaal: ${nl(v.b+10*v.a)} − ${v.b} = ${nl(10*v.a)}`,rondaf(10*v.a,2)),st(`Per stap: ${nl(10*v.a)} : 10 = ${nl(v.a)}`,v.a)],
  fouten:v=>[[rondaf(v.b+10*v.a,2),'Dat is de hoogte van het eindpunt. Je zoekt de toename per stap.'],[rondaf((v.b+10*v.a)/10,2),'Je vergat het beginpunt eraf te halen.'],[v.b,'Dat is het beginpunt.']],
  anders:v=>`Ga vanaf een punt op de lijn één stap naar rechts en kijk hoeveel je omhoog moet om de lijn weer te raken. Dat is de helling.`
});
L({id:'B5.gewogen',niv:9,dom:'B',sub:'statistiek',naam:'Gewogen gemiddelde',rm:true,dec:1,verwar:['B4.frequentie'],
  uitleg:'Bij een gewogen gemiddelde telt het ene cijfer zwaarder dan het andere. Vermenigvuldig elk cijfer met zijn weging, tel op, en deel door de som van de wegingen.',
  gen(r){ let c,w,s,t; do{ c=[r.int(40,90)/10,r.int(40,90)/10,r.int(40,90)/10]; w=[r.pick([1,2]),r.pick([1,2,3]),r.pick([2,3,4])]; s=c.reduce((a,x,i)=>a+x*w[i],0); t=w.reduce((a,b)=>a+b,0) }while(Math.abs(s/t*10-Math.round(s/t*10))>1e-9); return {c,w,s,t,vak:r.pick(CTX.vak)} },
  vraag:v=>`Voor ${v.vak} heb je deze cijfers:<div class="vtabel">${vtabelHtml(['Toets','Cijfer','Weging'],v.c.map((x,i)=>['Toets '+(i+1),nl(x),v.w[i]+'×']))}</div>Wat is je gemiddelde (op 1 decimaal)?`,
  antw:v=>rondaf(v.s/v.t,1),
  stappen:v=>[st(`Cijfer × weging: ${v.c.map((x,i)=>`${nl(x)}×${v.w[i]}`).join(' + ')} = ${nl(v.s)}`,rondaf(v.s,2)),st(`Som van de wegingen: ${v.w.join(' + ')} = ${v.t}`,v.t),st(`${nl(v.s)} : ${v.t} = ${nl(v.s/v.t)}`,rondaf(v.s/v.t,1))],
  fouten:v=>[[rondaf((v.c[0]+v.c[1]+v.c[2])/3,1),'Dat is het gewone gemiddelde. De toetsen tellen niet even zwaar.'],[rondaf(v.s/3,1),'Deel door de som van de wegingen, niet door het aantal toetsen.'],[rondaf(v.s,1),'Deel nog door de som van de wegingen.']],
  anders:v=>`Schrijf elk cijfer zo vaak op als zijn weging: ${v.c.map((x,i)=>Array(v.w[i]).fill(nl(x)).join(', ')).join(', ')}. Dat zijn ${v.t} cijfers. Neem daarvan het gewone gemiddelde.`
});
L({id:'B5.kruistabel',niv:9,dom:'B',sub:'tabellen',naam:'Percentages in een kruistabel',rm:true,dec:1,
  uitleg:'Lees de vraag goed: "van de meisjes" betekent dat je deelt door het totaal aantal meisjes, niet door alle leerlingen.',
  gen(r){ let a,b,c,d; do{ a=r.int(5,30);b=r.int(5,30);c=r.int(5,30);d=r.int(5,30) }while(![20,25,40,50,80].includes(a+b)||![20,25,40,50,80].includes(c+d)); return {a,b,c,d,act:r.pick(['fietsen naar school','bijbaantje hebben','lid zijn van een sportclub'])} },
  vraag:v=>`Een enquête onder leerlingen: ${v.act}?<div class="vtabel">${vtabelHtml(['','Ja','Nee','Totaal'],[['Meisjes',v.a,v.b,v.a+v.b],['Jongens',v.c,v.d,v.c+v.d],['Totaal',v.a+v.c,v.b+v.d,v.a+v.b+v.c+v.d]])}</div>Hoeveel procent van de meisjes zegt ja?`,
  antw:v=>rondaf(100*v.a/(v.a+v.b),1), eenheid:'%',
  stappen:v=>[st(`Meisjes in totaal: ${v.a+v.b}`,v.a+v.b),st(`Meisjes met ja: ${v.a}`,v.a),st(`${v.a} : ${v.a+v.b} × 100 = ${nl(100*v.a/(v.a+v.b))}%`,rondaf(100*v.a/(v.a+v.b),1))],
  fouten:v=>[[rondaf(100*v.a/(v.a+v.b+v.c+v.d),1),'Je deelde door alle leerlingen. De vraag gaat over de meisjes.'],[rondaf(100*v.a/(v.a+v.c),1),'Je deelde door iedereen die ja zegt. De vraag is: hoeveel procent van de meisjes.'],[v.a,'Dat is het aantal, geen percentage.']],
  anders:v=>`Bedek in gedachten de rij van de jongens. Je kijkt alleen naar de meisjes: ${v.a} van de ${v.a+v.b}.`
});

// ===== Niveau 6 · 3F in aanloop · ongeveer 4e klas =====
const SUP = n => String(n).split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(c)]).join('');
const wn = (m,n) => `${nl(m)} × 10${SUP(n)}`;           // wetenschappelijke notatie als tekst
// ---------- Getallen ----------
L({id:'G6.wetnot',niv:10,dom:'G',sub:'getalbegrip',naam:'Wetenschappelijke notatie',
  uitleg:'Grote getallen schrijf je kort als getal × macht van 10. 4 500 000 = 4,5 × 10⁶: de komma schuift 6 plaatsen. Het eerste getal ligt altijd tussen 1 en 10.',
  gen(r){ const m=r.pick([1.2,2.5,3.2,4.5,6,7.8,9.1,1.05,8.4]),n=r.int(3,9); return {m,n,x:rondaf(m*10**n,0),type:r.pick(['getal','exp']),c:r.pick(['Een land heeft','Een filmpje heeft','Een game is','De zon staat op'])} },
  vraag:v=>v.type==='getal'?`Een getal is in wetenschappelijke notatie <b>${wn(v.m,v.n)}</b>. Schrijf het als gewoon getal.`:`Je schrijft <b>${nl(v.x)}</b> in wetenschappelijke notatie als ${nl(v.m)} × 10<sup>?</sup>. Wat is de exponent?`,
  antw:v=>v.type==='getal'?v.x:v.n,
  stappen:v=>v.type==='getal'?[st(`10${SUP(v.n)} = een 1 met ${v.n} nullen = ${nl(10**v.n)}`,10**v.n),st(`${nl(v.m)} × ${nl(10**v.n)} = ${nl(v.x)}`,v.x)]:[st(`Zet de komma achter het eerste cijfer: ${nl(v.m)}`,v.m),st(`De komma schuift ${v.n} plaatsen, dus de exponent is ${v.n}`,v.n)],
  fouten:v=>v.type==='getal'?[[rondaf(v.m*10**(v.n-1),0),`Keer 10${SUP(v.n)} schuift de komma ${v.n} plaatsen naar rechts. Tel opnieuw.`],[rondaf(v.m*10**(v.n+1),0),`Je schoof de komma één plaats te ver. Het zijn ${v.n} plaatsen.`],[rondaf(v.m*v.n*10,1),'10 tot de macht '+v.n+' is niet 10 × '+v.n+'.']]:[[v.n+1,'Je telde alle cijfers. De exponent is het aantal plaatsen dat de komma schuift.'],[v.n-1,'Tel de plaatsen nog eens vanaf de komma achter het eerste cijfer.']],
  anders:v=>`Elke keer × 10 schuift de komma één plaats. ${nl(v.m)} → ${[1,2,3].map(i=>nl(rondaf(v.m*10**i,2))).join(' → ')} → … Na ${v.n} keer heb je ${nl(v.x)}.`,
  koppel:(v,r)=>({vraag:'Koppel de getallen die even groot zijn.',paren:r.shuffle([['3 × 10³','3000'],['3 × 10⁴','30 000'],['3,5 × 10³','3500'],['3,5 × 10⁴','35 000'],['3 × 10⁶','3 000 000'],['3,5 × 10⁶','3 500 000']]).slice(0,4)})
});
L({id:'G6.rekenvolgorde',niv:10,dom:'G',sub:'bewerkingen',naam:'Rekenvolgorde met machten',verwar:['G3.volgorde'],
  uitleg:'Volgorde: eerst haakjes, dan machten, dan × en :, dan + en −. 3 + 2 × 4² = 3 + 2 × 16 = 35.',
  gen(r){ const t=r.pick(['a','b','c']); let a,b,c; do{ a=r.int(2,9);b=r.int(2,9);c=r.int(2,6) }while(t==='c'&&a*a<=b*c); return {t,a,b,c} },
  vraag:v=>`Reken uit: <b>${v.t==='a'?`${v.a} + ${v.b} × ${v.c}²`:v.t==='b'?`(${v.a} + ${v.b})² − ${v.c}`:`${v.a}² − ${v.b} × ${v.c}`}</b>`,
  antw:v=>v.t==='a'?v.a+v.b*v.c*v.c:v.t==='b'?(v.a+v.b)**2-v.c:v.a*v.a-v.b*v.c,
  stappen:v=>v.t==='a'?[st(`Macht eerst: ${v.c}² = ${v.c*v.c}`,v.c*v.c),st(`Dan keer: ${v.b} × ${v.c*v.c} = ${v.b*v.c*v.c}`,v.b*v.c*v.c),st(`Dan plus: ${v.a} + ${v.b*v.c*v.c} = ${v.a+v.b*v.c*v.c}`,v.a+v.b*v.c*v.c)]:v.t==='b'?[st(`Haakjes eerst: ${v.a} + ${v.b} = ${v.a+v.b}`,v.a+v.b),st(`Macht: ${v.a+v.b}² = ${(v.a+v.b)**2}`,(v.a+v.b)**2),st(`Min: ${(v.a+v.b)**2} − ${v.c} = ${(v.a+v.b)**2-v.c}`,(v.a+v.b)**2-v.c)]:[st(`Macht eerst: ${v.a}² = ${v.a*v.a}`,v.a*v.a),st(`Dan keer: ${v.b} × ${v.c} = ${v.b*v.c}`,v.b*v.c),st(`Min: ${v.a*v.a} − ${v.b*v.c} = ${v.a*v.a-v.b*v.c}`,v.a*v.a-v.b*v.c)],
  fouten:v=>v.t==='a'?[[(v.a+v.b)*v.c*v.c,'Je rekende van links naar rechts. Keer gaat vóór plus.'],[v.a+(v.b*v.c)**2,'Het kwadraat hoort alleen bij de '+v.c+', niet bij '+v.b+' × '+v.c+'.'],[v.a+v.b*v.c*2,v.c+'² is '+v.c+' × '+v.c+', niet '+v.c+' × 2.']]:v.t==='b'?[[v.a*v.a+v.b*v.b-v.c,'(a + b)² is niet a² + b². Reken eerst de haakjes uit.'],[2*(v.a+v.b)-v.c,'Kwadrateren is keer zichzelf, niet keer 2.']]:[[(v.a*v.a-v.b)*v.c,'Keer gaat vóór min.'],[2*v.a-v.b*v.c,v.a+'² is '+v.a+' × '+v.a+'.']].filter(x=>x[0]>=0),
  anders:v=>`Zet in gedachten haakjes om wat eerst moet. Machten binden het sterkst, dan × en :, en pas als laatste + en −.`,
  volgorde:true
});
L({id:'G6.breukrekenen',niv:10,dom:'G',sub:'breuken',naam:'Breuken vermenigvuldigen en delen',toon:x=>fr(x),verwar:['G5.breukdelen'],
  uitleg:'Breuken vermenigvuldigen: teller × teller en noemer × noemer. ⅔ × ¾ = 6/12 = ½. Delen door een breuk: vermenigvuldigen met het omgekeerde.',
  gen(r){ const B=[[1,2],[1,3],[2,3],[1,4],[3,4],[2,5],[3,5],[5,6],[3,8]]; let p,q; do{ p=r.pick(B);q=r.pick(B) }while(p===q); return {t1:p[0],n1:p[1],t2:q[0],n2:q[1],op:r.pick(['×',':'])} },
  vraag:v=>`Reken uit en schrijf als breuk: <b>${breuk(v.t1,v.n1)} ${v.op} ${breuk(v.t2,v.n2)}</b>`,
  antw:v=>v.op==='×'?(v.t1*v.t2)/(v.n1*v.n2):(v.t1*v.n2)/(v.n1*v.t2),
  stappen:v=>v.op==='×'?[st(`Tellers: ${v.t1} × ${v.t2} = ${v.t1*v.t2}`,v.t1*v.t2),st(`Noemers: ${v.n1} × ${v.n2} = ${v.n1*v.n2}`,v.n1*v.n2),st(`${v.t1*v.t2}/${v.n1*v.n2} = ${fr((v.t1*v.t2)/(v.n1*v.n2))}`,(v.t1*v.t2)/(v.n1*v.n2))]:[st(`Omgekeerde van ${v.t2}/${v.n2} is ${v.n2}/${v.t2}`),st(`${v.t1}/${v.n1} × ${v.n2}/${v.t2} = ${v.t1*v.n2}/${v.n1*v.t2}`),st(`Vereenvoudigd: ${fr((v.t1*v.n2)/(v.n1*v.t2))}`,(v.t1*v.n2)/(v.n1*v.t2))],
  fouten:v=>v.op==='×'?[[(v.t1+v.t2)/(v.n1+v.n2),'Bij vermenigvuldigen tel je tellers en noemers niet op.'],[(v.t1*v.t2)/v.n1,'Vermenigvuldig ook de noemers.'],[(v.t1*v.n2)/(v.n1*v.t2),'Je deelde. Hier moet je vermenigvuldigen.']]:[[(v.t1*v.t2)/(v.n1*v.n2),'Je vermenigvuldigde. Delen = vermenigvuldigen met het omgekeerde.'],[(v.n1*v.t2)/(v.t1*v.n2),'Je draaide de verkeerde breuk om. Alleen de tweede breuk draai je om.']],
  anders:v=>v.op==='×'?`"${fr(v.t1/v.n1)} × ${fr(v.t2/v.n2)}" betekent ${fr(v.t1/v.n1)} deel van ${fr(v.t2/v.n2)}. Neem eerst ${fr(v.t2/v.n2)} van een pizza en daarvan weer ${fr(v.t1/v.n1)}: dat stuk is kleiner dan allebei.`:`"${fr(v.t1/v.n1)} : ${fr(v.t2/v.n2)}" betekent: hoe vaak past ${fr(v.t2/v.n2)} in ${fr(v.t1/v.n1)}? Maak eerst dezelfde noemer, dan kun je de tellers delen.`
});
L({id:'G6.wortelschatten',niv:10,dom:'G',sub:'negatief',naam:'Wortel uitrekenen in een context',rm:true,dec:1,verwar:['G5.wortel'],
  uitleg:'Bij een vierkant is zijde × zijde = oppervlakte. Ken je de oppervlakte, dan is de zijde de wortel: √oppervlakte. Schat eerst tussen welke hele getallen het ligt.',
  gen(r){ let x; do{ x=r.int(20,500) }while(Number.isInteger(Math.sqrt(x))); return {x,a:Math.floor(Math.sqrt(x)),c:r.pick(['grasveld','schoolplein','zwembad','moestuintje','podium'])} },
  vraag:v=>`Een vierkant ${v.c} heeft een oppervlakte van ${v.x} m². Hoe lang is één zijde? Rond af op 1 decimaal.`,
  antw:v=>rondaf(Math.sqrt(v.x),1), eenheid:'m',
  stappen:v=>[st(`Schatting: ${v.a}² = ${v.a*v.a} en ${v.a+1}² = ${(v.a+1)**2}, dus tussen ${v.a} en ${v.a+1}`,v.a*v.a),st(`Rekenmachine: √${v.x} ≈ ${nl(rondaf(Math.sqrt(v.x),2))}`,rondaf(Math.sqrt(v.x),2)),st(`Afgerond: ${nl(rondaf(Math.sqrt(v.x),1))} m`,rondaf(Math.sqrt(v.x),1))],
  fouten:v=>[[rondaf(v.x/2,1),'De wortel is niet de helft. Zoek het getal dat keer zichzelf '+v.x+' is.'],[rondaf(v.x/4,1),'Je deelde door 4 zijden. Maar oppervlakte = zijde × zijde.'],[v.a,'Je rondde af op een heel getal. De vraag is 1 decimaal.']],
  anders:v=>`Probeer: ${nl(v.a+.5)} × ${nl(v.a+.5)} = ${nl((v.a+.5)**2)}. Is dat meer of minder dan ${v.x}? Zo kom je steeds dichterbij. De rekenmachine doet het met √.`
});
// ---------- Verhoudingen ----------
L({id:'V6.groeinperioden',niv:10,dom:'V',sub:'groei',naam:'Groei over meerdere perioden',rm:true,verwar:['V5.groeifactor','V5.tweekortingen'],
  uitleg:'Groeit iets elke periode met hetzelfde percentage, dan vermenigvuldig je elke periode met dezelfde groeifactor. Na n perioden: beginwaarde × groeifactorⁿ.',
  gen(r){ const t=r.pick(['sparen','auto','volgers']); const D={sparen:{b:r.pick([500,1000,1500,2000,2500]),p:r.pick([1.5,2,2.5,3,4]),n:r.int(3,10),up:true,d:2,eh:'€',per:'jaar',zin:'Je zet {b} op een spaarrekening met {p}% rente per jaar (rente op rente). Hoeveel staat er na {n} jaar op?'},
    auto:{b:r.pick([12000,15000,18000,20000,24000]),p:r.pick([10,12,15,20]),n:r.int(2,6),up:false,d:2,eh:'€',per:'jaar',zin:'Een auto kost nieuw {b}. De waarde daalt elk jaar met {p}%. Wat is hij na {n} jaar waard?'},
    volgers:{b:r.pick([200,500,800,1200]),p:r.pick([5,8,10,12,15]),n:r.int(3,8),up:true,d:0,eh:'',per:'week',zin:'Een gamekanaal heeft {b} volgers. Het aantal groeit elke week met {p}%. Hoeveel volgers zijn het na {n} weken (afgerond)?'}}[t];
    return {t,...D,g:rondaf(D.up?1+D.p/100:1-D.p/100,4)} },
  vraag:v=>v.zin.replace('{b}',v.eh==='€'?eur(v.b):nl(v.b)).replace('{p}',nl(v.p)).replace('{n}',v.n),
  antw:v=>rondaf(v.b*v.g**v.n,v.d), eenheid:v=>v.eh,
  stappen:v=>[st(`Groeifactor per ${v.per}: ${nl(v.g)}`,v.g),st(`Na ${v.n} keer: ${nl(v.b)} × ${nl(v.g)}${SUP(v.n)}`),st(`= ${nl(rondaf(v.b*v.g**v.n,v.d))}`,rondaf(v.b*v.g**v.n,v.d))],
  fouten:v=>[[rondaf(v.b*(1+(v.up?1:-1)*v.n*v.p/100),v.d),'Je nam '+(v.per==='jaar'?'elk':'elke')+' '+v.per+' hetzelfde bedrag. Maar het percentage gaat steeds over de nieuwe waarde.'],[rondaf(v.b*v.g*v.n,v.d),'Je vermenigvuldigde met '+v.n+'. Je moet '+v.n+' keer met '+nl(v.g)+' vermenigvuldigen: tot de macht '+v.n+'.'],[rondaf(v.b*v.g**(v.n-1),v.d),'Tel de perioden: het zijn er '+v.n+'.']],
  anders:v=>({tekst:'Maak een tabel per '+v.per+'. Elke stap is × '+nl(v.g)+'.',tabel:{kop:[v.per,'waarde'],rijen:[0,1,2,3].map(i=>[i,nl(rondaf(v.b*v.g**i,2))]).concat([[v.n,nl(rondaf(v.b*v.g**v.n,v.d))]])}}),
  sab:v=>({intro:`Beginwaarde ${nl(v.b)}, ${v.per==='jaar'?'elk':'elke'} ${v.per} ${nl(v.p)}% ${v.up?'erbij':'eraf'}. Sem rekent de waarde na ${v.n} keer uit.`,stappen:[`${nl(v.p)}% van ${nl(v.b)} is ${nl(v.b*v.p/100)}.`,`Na ${v.n} keer is dat ${v.n} × ${nl(v.b*v.p/100)} = ${nl(v.n*v.b*v.p/100)} ${v.up?'erbij':'eraf'}.`,`Antwoord: ${nl(rondaf(v.b*(1+(v.up?1:-1)*v.n*v.p/100),v.d))}`],fout:1,juist:rondaf(v.b*v.g**v.n,v.d),check:rondaf(v.b*(1+(v.up?1:-1)*v.n*v.p/100),v.d),eenheid:v.eh,vraag:'Wat is de waarde echt?'+(v.d===0?' (rond af op een heel getal)':v.d===2?' (rond af op 2 decimalen)':''),uitleg:'Het percentage gaat '+(v.per==='jaar'?'elk':'elke')+' '+v.per+' over de nieuwe waarde. Daarom vermenigvuldig je met de groeifactor tot de macht '+v.n+'.',goed:[`Groeifactor ${nl(v.g)}`,`${nl(v.b)} × ${nl(v.g)}${SUP(v.n)} = ${nl(rondaf(v.b*v.g**v.n,v.d))}`]})
});
L({id:'V6.btwexcl',niv:10,dom:'V',sub:'procent',naam:'Prijs zonder btw terugrekenen',rm:true,verwar:['V4.terugrekenen','V4.btw'],
  uitleg:'De btw gaat over de prijs zónder btw. Een prijs met 21% btw is dus 121% van de prijs zonder btw. Deel door 1,21 (of door 1,09 bij 9% btw).',
  gen(r){ const b=r.pick([21,21,9]); const ex=b===21?r.pick([20,40,50,80,100,150,200,250,300,500]):r.pick([4,5,8,10,12,20,25,40]); return {b,ex,inc:rondaf(ex*(100+b)/100,2),d:b===21?r.pick(['koptelefoon','spelcomputer','fiets','gamestoel']):r.pick(['taart','boodschappen','schoolkantine-bestelling','lunch'])} },
  vraag:v=>`De ${v.d} kost ${eur(v.inc)} inclusief ${v.b}% btw. Wat is de prijs zonder btw?`,
  antw:v=>v.ex, eenheid:'€',
  stappen:v=>[st(`Prijs met btw = ${100+v.b}%`,100+v.b),st(`1% = ${nl(v.inc)} : ${100+v.b} = ${nl(rondaf(v.inc/(100+v.b),4))}`,rondaf(v.inc/(100+v.b),4)),st(`100% = ${eur(v.ex)}`,v.ex)],
  fouten:v=>[[rondaf(v.inc*(100-v.b)/100,2),`Je haalde ${v.b}% van ${eur(v.inc)} af. Maar die ${v.b}% ging over de lagere prijs zonder btw.`],[rondaf(v.inc-v.b,2),'Een percentage is geen bedrag in euro.'],[rondaf(v.inc*(100+v.b)/100,2),'Je telde de btw er nog een keer bij.']],
  anders:v=>({tekst:'Teken een strook: de prijs zonder btw is 100%, de btw is '+v.b+'% erbovenop. Samen '+(100+v.b)+'% = '+eur(v.inc)+'.',svg:FIG.balk([{w:100,label:'zonder btw (100%)',k:'b'},{w:v.b,label:v.b+'%',k:'a'}],eur(v.inc)+' = '+(100+v.b)+'%')}),
  tabel:v=>({kop:['Procent','Bedrag (€)'],rijen:[[100+v.b,v.inc],[100,v.ex]],leeg:[[1,1]]}),
  sab:v=>({intro:`De ${v.d} kost ${eur(v.inc)} inclusief ${v.b}% btw. Lars rekent de prijs zonder btw uit.`,stappen:[`De btw is ${v.b}% van ${eur(v.inc)}.`,`${nl(v.b/100)} × ${nl(v.inc)} = ${nl(rondaf(v.inc*v.b/100,2))}`,`Zonder btw: ${eur(rondaf(v.inc*(100-v.b)/100,2))}`],fout:0,juist:v.ex,check:rondaf(v.inc*(100-v.b)/100,2),eenheid:'€',vraag:'Wat is de prijs zonder btw echt?',uitleg:'De btw is '+v.b+'% van de prijs zonder btw, niet van de prijs met btw. Deel door '+nl((100+v.b)/100)+'.',goed:[`${eur(v.inc)} = ${100+v.b}%`,`${nl(v.inc)} : ${nl((100+v.b)/100)} = ${eur(v.ex)}`]})
});
L({id:'V6.wisselkoers',niv:10,dom:'V',sub:'vtabel',naam:'Wisselkoersen',rm:true,dec:2,
  uitleg:'Een wisselkoers is een verhouding: 1 euro = 1,08 dollar. Van euro naar dollar: keer 1,08. Van dollar naar euro: delen door 1,08. Controleer: in de munt met het kleinere bedrag per eenheid krijg je meer.',
  gen(r){ const [munt,k]=r.pick([['Amerikaanse dollar',1.08],['Britse pond',0.85],['Zwitserse frank',0.95],['Turkse lira',35],['Japanse yen',160],['Zweedse kroon',11.5]]); return {munt,k,naarEur:r.ja(),b:r.pick([20,50,75,120,250,400]),c:r.pick(['voor een concertkaartje','voor je vakantie','voor een game in een buitenlandse webshop','voor souvenirs'])} },
  vraag:v=>v.naarEur?`Je betaalt ${nl(v.b)} ${v.munt} ${v.c}. De koers is 1 euro = ${nl(v.k)} ${v.munt}. Hoeveel euro is dat (op 2 decimalen)?`:`Je wisselt ${eur(v.b)} ${v.c}. De koers is 1 euro = ${nl(v.k)} ${v.munt}. Hoeveel ${v.munt} krijg je?`,
  antw:v=>v.naarEur?rondaf(v.b/v.k,2):rondaf(v.b*v.k,2), eenheid:v=>v.naarEur?'€':v.munt,
  stappen:v=>v.naarEur?[st(`1 euro = ${nl(v.k)} ${v.munt}`,v.k),st(`${nl(v.b)} : ${nl(v.k)} ≈ ${nl(rondaf(v.b/v.k,2))} euro`,rondaf(v.b/v.k,2))]:[st(`1 euro = ${nl(v.k)} ${v.munt}`,v.k),st(`${nl(v.b)} × ${nl(v.k)} = ${nl(rondaf(v.b*v.k,2))} ${v.munt}`,rondaf(v.b*v.k,2))],
  fouten:v=>v.naarEur?[[rondaf(v.b*v.k,2),'Je vermenigvuldigde. Van de vreemde munt naar euro deel je door de koers.'],[v.b,'Je moet nog omrekenen met de koers.']]:[[rondaf(v.b/v.k,2),'Je deelde. Van euro naar de vreemde munt vermenigvuldig je met de koers.'],[v.b,'Je moet nog omrekenen met de koers.']],
  anders:v=>({tekst:'Zet het in een verhoudingstabel. Wat je met de ene rij doet, doe je met de andere.',tabel:{kop:['euro',v.munt],rijen:v.naarEur?[['1',nl(v.k)],['?',nl(v.b)]]:[['1',nl(v.k)],[nl(v.b),'?']]}}),
  tabel:v=>v.naarEur?{kop:['Euro',v.munt],rijen:[[1,v.k],[rondaf(v.b/v.k,2),v.b]],leeg:[[1,0]]}:{kop:['Euro',v.munt],rijen:[[1,v.k],[v.b,rondaf(v.b*v.k,2)]],leeg:[[1,1]]}
});
L({id:'V6.verdelen3',niv:10,dom:'V',sub:'vtabel',naam:'Verdelen in een verhouding met drie delen',rm:true,verwar:['V5.mengverhouding'],
  uitleg:'Bij een verhouding 2 : 3 : 5 zijn er 2 + 3 + 5 = 10 delen. Reken uit hoeveel 1 deel is en vermenigvuldig.',
  gen(r){ const a=r.int(1,4),b=r.int(1,5),c=r.int(2,6),k=r.pick([5,10,12,15,20,25,40]); const [n1,n2,n3]=r.shuffle(NAMEN).slice(0,3); return {a,b,c,k,T:k*(a+b+c),n1,n2,n3,wat:r.pick(['het prijzengeld van een gametoernooi','de opbrengst van een sponsorloop','de winst van een schoolproject'])} },
  vraag:v=>`${v.n1}, ${v.n2} en ${v.n3} verdelen ${v.wat}: ${eur(v.T)}. Ze verdelen in de verhouding ${v.a} : ${v.b} : ${v.c}. Hoeveel krijgt ${v.n2}?`,
  antw:v=>v.b*v.k, eenheid:'€',
  stappen:v=>[st(`Aantal delen: ${v.a} + ${v.b} + ${v.c} = ${v.a+v.b+v.c}`,v.a+v.b+v.c),st(`1 deel: ${v.T} : ${v.a+v.b+v.c} = ${v.k}`,v.k),st(`${v.n2}: ${v.b} × ${v.k} = ${eur(v.b*v.k)}`,v.b*v.k)],
  fouten:v=>[[rondaf(v.T/3,2),'Je verdeelde eerlijk in drieën. Bij een verhouding krijgt iedereen een ander aantal delen.'],[v.k,'Dat is 1 deel. '+v.n2+' krijgt '+v.b+' delen.'],[rondaf(v.T*v.b/10,2),'Deel door het totaal aantal delen: '+(v.a+v.b+v.c)+'.']],
  anders:v=>({tekst:'Teken een strook met alle delen.',svg:FIG.balk([{w:v.a,label:v.n1,k:'zacht'},{w:v.b,label:v.n2,k:'a'},{w:v.c,label:v.n3,k:'b'}],eur(v.T)+' = '+(v.a+v.b+v.c)+' delen')}),
  tabel:v=>({kop:['Delen','Bedrag (€)'],rijen:[[v.a+v.b+v.c,v.T],[1,v.k],[v.b,v.b*v.k]],leeg:[[1,1],[2,1]]})
});
// ---------- Meten en meetkunde ----------
L({id:'M6.pythagoras',niv:10,dom:'M',sub:'meetkunde',naam:'Stelling van Pythagoras',rm:true,dec:1,
  uitleg:'In een rechthoekige driehoek geldt: a² + b² = c², waarbij c de schuine zijde is (tegenover de rechte hoek). Schuine zijde zoeken: optellen en wortel. Rechthoekszijde zoeken: aftrekken en wortel.',
  gen(r){ const t=r.pick(['schuin','schuin','zijde']); const a=r.int(3,12); let b,c; if(t==='schuin'){ do{ b=r.int(4,16) }while(b===a) } else c=r.int(a+2,a+12);
    return {t,a,b,c,ctx:r.pick(t==='schuin'?['Een rechthoekig grasveld is {a} m bij {b} m. Je steekt schuin over. Hoe lang is die route?','Een tv-scherm is {a} dm hoog en {b} dm breed. Hoe lang is de diagonaal?','Een skatehelling is {a} dm hoog en {b} dm lang (vlakke kant). Hoe lang is de schuine plank?']:['Een ladder van {c} m staat tegen een muur. De voet staat {a} m van de muur. Hoe hoog komt de ladder?','Een vlieger hangt aan een touw van {c} m. Je staat {a} m van het punt recht onder de vlieger. Hoe hoog hangt hij?'])} },
  vraag:v=>v.ctx.replace('{a}',v.a).replace('{b}',v.b).replace('{c}',v.c)+' Rond af op 1 decimaal.',
  antw:v=>v.t==='schuin'?rondaf(Math.sqrt(v.a*v.a+v.b*v.b),1):rondaf(Math.sqrt(v.c*v.c-v.a*v.a),1), eenheid:v=>v.ctx.includes(' dm')?'dm':'m',
  stappen:v=>v.t==='schuin'?[st(`${v.a}² + ${v.b}² = ${v.a*v.a} + ${v.b*v.b} = ${v.a*v.a+v.b*v.b}`,v.a*v.a+v.b*v.b),st(`√${v.a*v.a+v.b*v.b} ≈ ${nl(rondaf(Math.sqrt(v.a*v.a+v.b*v.b),1))}`,rondaf(Math.sqrt(v.a*v.a+v.b*v.b),1))]:[st(`Schuine zijde is ${v.c}: ${v.c}² − ${v.a}² = ${v.c*v.c} − ${v.a*v.a} = ${v.c*v.c-v.a*v.a}`,v.c*v.c-v.a*v.a),st(`√${v.c*v.c-v.a*v.a} ≈ ${nl(rondaf(Math.sqrt(v.c*v.c-v.a*v.a),1))}`,rondaf(Math.sqrt(v.c*v.c-v.a*v.a),1))],
  fouten:v=>v.t==='schuin'?[[v.a+v.b,'De schuine zijde is korter dan de twee andere samen. Gebruik a² + b² = c².'],[v.a*v.a+v.b*v.b,'Je vergat de wortel te trekken.'],[rondaf(Math.sqrt(Math.abs(v.b*v.b-v.a*v.a)),1),'Bij de schuine zijde tel je de kwadraten op.']]:[[rondaf(Math.sqrt(v.c*v.c+v.a*v.a),1),'De ladder (of het touw) is al de schuine zijde. Trek de kwadraten af.'],[v.c-v.a,'Zijden mag je niet zomaar aftrekken. Werk met de kwadraten.'],[v.c*v.c-v.a*v.a,'Je vergat de wortel te trekken.']],
  anders:v=>`Teken de driehoek en zet een boogje bij de rechte hoek. De langste zijde ligt daar tegenover. ${v.t==='schuin'?'Die zoek je: kwadraten optellen, dan de wortel.':'Die ken je al ('+v.c+'): kwadraten aftrekken, dan de wortel.'} Controle: de schuine zijde is altijd de langste.`,
  sab:v=>v.t==='schuin'?({intro:`Een rechthoek is ${v.a} bij ${v.b}. Mila rekent de diagonaal uit.`,stappen:[`De diagonaal gaat langs beide zijden.`,`${v.a} + ${v.b} = ${v.a+v.b}`,`Antwoord: ${v.a+v.b}`],fout:0,juist:rondaf(Math.sqrt(v.a*v.a+v.b*v.b),1),check:v.a+v.b,vraag:'Hoe lang is de diagonaal echt (1 decimaal)?',uitleg:'Schuin oversteken is korter dan langs de randen lopen. Gebruik Pythagoras: a² + b² = c².',goed:[`${v.a}² + ${v.b}² = ${v.a*v.a+v.b*v.b}`,`√${v.a*v.a+v.b*v.b} ≈ ${nl(rondaf(Math.sqrt(v.a*v.a+v.b*v.b),1))}`]}):({intro:`Een ladder van ${v.c} m staat ${v.a} m van de muur. Mila rekent uit hoe hoog hij komt.`,stappen:[`${v.c}² + ${v.a}² = ${v.c*v.c+v.a*v.a}`,`√${v.c*v.c+v.a*v.a} ≈ ${nl(rondaf(Math.sqrt(v.c*v.c+v.a*v.a),1))}`,`Antwoord: ${nl(rondaf(Math.sqrt(v.c*v.c+v.a*v.a),1))} m`],fout:0,juist:rondaf(Math.sqrt(v.c*v.c-v.a*v.a),1),check:rondaf(Math.sqrt(v.c*v.c+v.a*v.a),1),eenheid:'m',vraag:'Hoe hoog komt de ladder echt (1 decimaal)?',uitleg:'De ladder is de schuine zijde. Dan trek je de kwadraten af. De hoogte kan nooit langer zijn dan de ladder.',goed:[`${v.c}² − ${v.a}² = ${v.c*v.c-v.a*v.a}`,`√${v.c*v.c-v.a*v.a} ≈ ${nl(rondaf(Math.sqrt(v.c*v.c-v.a*v.a),1))}`]})
});
L({id:'M6.prisma',niv:10,dom:'M',sub:'inhoud',naam:'Inhoud van een prisma',rm:true,verwar:['M5.cilinder'],
  uitleg:'Inhoud van een prisma = oppervlakte grondvlak × hoogte (lengte). Is het grondvlak een driehoek, dan is dat ½ × basis × hoogte van de driehoek.',
  gen(r){ const t=r.pick(['doos','tent']); return t==='doos'?{t,b:r.pick([4,5,6,8]),h:r.pick([3,4,5,6]),l:r.pick([15,20,25,30]),eh:cm3,c:'Een chocoladedoos heeft de vorm van een driehoekig prisma. De driehoek is {b} cm breed en {h} cm hoog. De doos is {l} cm lang.'}:{t,b:r.pick([2,3,4]),h:r.pick([1.5,2,2.5]),l:r.pick([2,3,4]),eh:m3,c:'Een tent heeft de vorm van een driehoekig prisma. De voorkant is een driehoek van {b} m breed en {h} m hoog. De tent is {l} m lang.'} },
  vraag:v=>v.c.replace('{b}',nl(v.b)).replace('{h}',nl(v.h)).replace('{l}',nl(v.l))+' Wat is de inhoud?',
  antw:v=>rondaf(v.b*v.h/2*v.l,2), eenheid:v=>v.eh,
  stappen:v=>[st(`Grondvlak (driehoek): ½ × ${nl(v.b)} × ${nl(v.h)} = ${nl(v.b*v.h/2)}`,rondaf(v.b*v.h/2,3)),st(`Inhoud: ${nl(v.b*v.h/2)} × ${nl(v.l)} = ${nl(v.b*v.h/2*v.l)} ${v.eh}`,rondaf(v.b*v.h/2*v.l,2))],
  fouten:v=>[[rondaf(v.b*v.h*v.l,2),'Je vergat ½: het grondvlak is een driehoek, geen rechthoek.'],[rondaf(v.b*v.h/2,3),'Dat is alleen de oppervlakte van de driehoek. Vermenigvuldig nog met de lengte.'],[rondaf(v.b*v.h/2*v.l/3,2),'Delen door 3 hoort bij een piramide, niet bij een prisma.']],
  anders:v=>`Een prisma is een stapel gelijke plakjes. Eén plakje van 1 ${v.eh===cm3?'cm':'m'} dik heeft de vorm van de driehoek (½ × ${nl(v.b)} × ${nl(v.h)}). Er liggen ${nl(v.l)} plakjes achter elkaar.`
});
L({id:'M6.inhoudeenheden',niv:10,dom:'M',sub:'eenheden',naam:'Inhoudsmaten in grote stappen',rm:true,dec:4,verwar:['M4.inhoudmaten'],
  uitleg:'Bij inhoud is elke stap in het metriek stelsel × 1000: 1 m³ = 1000 dm³ = 1 000 000 cm³. 1 dm³ = 1 liter en 1 cm³ = 1 ml.',
  gen(r){ const [u1,u2,f]=r.pick([['m³','liter',1000],['m³','cm³',1000000],['dm³','cm³',1000],['liter','ml',1000],['liter','cl',100],['m³','dl',10000],['cl','ml',10]]); const y=r.pick([0.25,0.5,1.2,2.5,3.75,4.5,0.08,6]); const omlaag=r.ja(); return omlaag?{van:u1,naar:u2,x:y,y:rondaf(y*f,6),f,omlaag}:{van:u2,naar:u1,x:rondaf(y*f,6),y,f,omlaag} },
  vraag:v=>`Reken om: ${nl(v.x)} ${v.van} = … ${v.naar}`,
  antw:v=>v.y, eenheid:v=>v.naar,
  stappen:v=>v.omlaag?[st(`1 ${v.van} = ${nl(v.f)} ${v.naar}`,v.f),st(`${nl(v.x)} × ${nl(v.f)} = ${nl(v.y)} ${v.naar}`,v.y)]:[st(`1 ${v.naar} = ${nl(v.f)} ${v.van}`,v.f),st(`${nl(v.x)} : ${nl(v.f)} = ${nl(v.y)} ${v.naar}`,v.y)],
  fouten:v=>v.omlaag?[[rondaf(v.x/v.f,8),'Naar een kleinere eenheid krijg je een groter getal: vermenigvuldigen.'],[rondaf(v.x*v.f/10,6),'De stap is te klein. 1 '+v.van+' = '+nl(v.f)+' '+v.naar+'.'],[rondaf(v.x*v.f*10,6),'De stap is te groot. 1 '+v.van+' = '+nl(v.f)+' '+v.naar+'.']]:[[rondaf(v.x*v.f,6),'Naar een grotere eenheid krijg je een kleiner getal: delen.'],[rondaf(v.x/v.f*10,6),'De stap is te klein. 1 '+v.naar+' = '+nl(v.f)+' '+v.van+'.'],[rondaf(v.x/v.f/10,8),'De stap is te groot. 1 '+v.naar+' = '+nl(v.f)+' '+v.van+'.']],
  anders:v=>({tekst:'Gebruik het inhoudstrapje. Elke trede is × 1000 (bij liters en ml: dl en cl tussendoor, elk × 10).',tabel:{kop:['m³','dm³ = liter','cm³ = ml'],rijen:[['1','1000','1 000 000']]}}),
  koppel:(v,r)=>({vraag:'Koppel de inhouden die even groot zijn.',paren:r.shuffle([['2,5 m³','2500 liter'],['0,5 m³','500 000 cm³'],['3 liter','300 cl'],['75 cl','0,75 liter'],['4 dm³','4000 ml'],['0,2 m³','2000 dl']]).slice(0,4)})
});
L({id:'M6.schaalopp',niv:10,dom:'M',sub:'oppervlak',naam:'Oppervlakte op een kaart met schaal',rm:true,dec:4,verwar:['M5.vergroten','V3.schaal'],
  uitleg:'Reken eerst de lengtes om naar echte lengtes in km. Vermenigvuldig dan pas. Doe je het andersom, dan moet je de schaal twee keer gebruiken (in de lengte én in de breedte).',
  gen(r){ return {s:r.pick([10000,20000,50000,100000]),a:r.int(2,8),b:r.int(2,8),c:r.pick(['natuurgebied','meer','vakantiepark','bos','festivalterrein'])} },
  vraag:v=>`Op een kaart met schaal 1 : ${nl(v.s)} is een ${v.c} een rechthoek van ${v.a} cm bij ${v.b} cm. Hoeveel km² is het in het echt?`,
  antw:v=>rondaf(v.a*v.b*(v.s/100000)**2,4), eenheid:km2,
  stappen:v=>[st(`Lengte: ${v.a} × ${nl(v.s)} = ${nl(v.a*v.s)} cm = ${nl(v.a*v.s/100000)} km`,rondaf(v.a*v.s/100000,4)),st(`Breedte: ${v.b} × ${nl(v.s)} = ${nl(v.b*v.s)} cm = ${nl(v.b*v.s/100000)} km`,rondaf(v.b*v.s/100000,4)),st(`Oppervlakte: ${nl(v.a*v.s/100000)} × ${nl(v.b*v.s/100000)} = ${nl(v.a*v.b*(v.s/100000)**2)} km²`,rondaf(v.a*v.b*(v.s/100000)**2,4))],
  fouten:v=>[[rondaf(v.a*v.b*v.s/100000,4),'Je gebruikte de schaal maar één keer. Het gebied wordt in de lengte én in de breedte groter.'],[rondaf(v.a*v.b*(v.s/100000)**2*100,4),'Let op: 1 km = 100 000 cm.'],[rondaf((v.a+v.b)*v.s/100000,4),'Dat lijkt op een omtrek. Voor oppervlakte vermenigvuldig je lengte en breedte.']],
  anders:v=>`1 cm op de kaart is ${nl(v.s/100000)} km echt. Een vierkantje van 1 cm bij 1 cm op de kaart is dus ${nl(v.s/100000)} × ${nl(v.s/100000)} = ${nl((v.s/100000)**2)} km². Het gebied is ${v.a*v.b} van die vierkantjes.`
});
// ---------- Verbanden ----------
L({id:'B6.tweepunten',niv:10,dom:'B',sub:'formules',naam:'Formule uit twee gegevens',rm:true,verwar:['B5.tabelformule'],
  uitleg:'Bij een lineair verband: toename per stap = (verschil in uitkomst) : (verschil in invoer). Het vaste bedrag reken je terug vanuit één gegeven.',
  gen(r){ const a=r.pick([1.5,2,2.5,3,0.5]),b=r.pick([3,4,5,6,7.5]); const x1=r.int(2,8),x2=x1+r.int(3,9),n=r.pick([15,20,25,30]); const c=r.pick([['Een taxirit van','km','kost'],['Een feestzaal huren voor','personen','kost'],['Een bowlingavond met','spelletjes','kost']]); return {a,b,x1,x2,n,y1:rondaf(a*x1+b,2),y2:rondaf(a*x2+b,2),c} },
  vraag:v=>`${v.c[0]} ${v.x1} ${v.c[1]} ${v.c[2]} ${eur(v.y1)}. ${v.c[0]} ${v.x2} ${v.c[1]} ${v.c[2]} ${eur(v.y2)}. Er is een vast bedrag plus een bedrag per stuk. Wat kost het voor ${v.n} ${v.c[1]}?`,
  antw:v=>rondaf(v.a*v.n+v.b,2), eenheid:'€',
  stappen:v=>[st(`Verschil: ${nl(v.y2)} − ${nl(v.y1)} = ${nl(v.y2-v.y1)} voor ${v.x2-v.x1} ${v.c[1]}`,rondaf(v.y2-v.y1,2)),st(`Per stuk: ${nl(v.y2-v.y1)} : ${v.x2-v.x1} = ${nl(v.a)}`,v.a),st(`Vast bedrag: ${nl(v.y1)} − ${v.x1} × ${nl(v.a)} = ${nl(v.b)}`,v.b),st(`Bij ${v.n}: ${nl(v.a)} × ${v.n} + ${nl(v.b)} = ${eur(v.a*v.n+v.b)}`,rondaf(v.a*v.n+v.b,2))],
  fouten:v=>[[rondaf(v.y1/v.x1*v.n,2),'Je deed alsof er geen vast bedrag is. Dan is het niet evenredig.'],[rondaf(v.a*v.n,2),'Je vergat het vaste bedrag.'],[rondaf((v.y2-v.y1)*v.n+v.b,2),'Deel de toename nog door het aantal '+v.c[1]+' ertussen.']],
  anders:v=>({tekst:'Zet de twee gegevens in een tabel en kijk wat er per stap bijkomt.',tabel:{kop:[v.c[1],'kosten (€)'],rijen:[[0,'?'],[v.x1,nl(v.y1)],[v.x2,nl(v.y2)],[v.n,'?']]}}),
  v3:v=>({vraag:`${v.x1} ${v.c[1]} kost ${eur(v.y1)} en ${v.x2} ${v.c[1]} kost ${eur(v.y2)}. Leg uit hoe je het vaste bedrag vindt.`,
    goed:`${v.x2-v.x1} ${v.c[1]} meer kost ${eur(v.y2-v.y1)} meer, dus ${eur(v.a)} per stuk. Bij ${v.x1} is dat ${eur(v.a*v.x1)}, dus het vaste bedrag is ${eur(v.y1)} − ${eur(v.a*v.x1)} = ${eur(v.b)}.`,
    bijna:`Per stuk is ${eur(v.a)}. Het vaste bedrag is ${eur(v.y1)} − ${eur(v.a)} = ${eur(rondaf(v.y1-v.a,2))}.`,
    fout:`${eur(v.y1)} : ${v.x1} = ${eur(rondaf(v.y1/v.x1,2))} per stuk, dus er is geen vast bedrag.`,
    kijkwijzer:['Is de prijs per stuk uit het verschil gehaald?','Is het vaste bedrag teruggerekend met alle stuks, niet met één?','Klopt de formule voor allebei de gegevens?']})
});
L({id:'B6.exptabel',niv:10,dom:'B',sub:'tabellen',naam:'Exponentiële groei in een tabel',rm:true,verwar:['B5.tabelformule'],
  uitleg:'Bij lineaire groei komt er steeds hetzelfde getal bij. Bij exponentiële groei wordt het steeds met hetzelfde getal vermenigvuldigd: de groeifactor = waarde : vorige waarde.',
  gen(r){ return {b:r.pick([100,200,400,500,1000]),g:r.pick([1.1,1.2,1.5,2,0.8,0.5,0.9]),type:r.pick(['factor','verder']),n:r.int(5,7),c:r.pick([['Week','Aantal'],['Uur','Aantal bacteriën'],['Jaar','Waarde (€)'],['Dag','Views']])} },
  vraag:v=>`De waarden in de tabel groeien exponentieel.<div class="vtabel">${vtabelHtml(v.c,[0,1,2,3].map(t=>[t,nl(rondaf(v.b*v.g**t,2))]))}</div>${v.type==='factor'?'Wat is de groeifactor?':`Welke waarde hoort bij ${v.c[0].toLowerCase()} ${v.n}? Rond af op 2 decimalen.`}`,
  antw:v=>v.type==='factor'?v.g:rondaf(v.b*v.g**v.n,2),
  stappen:v=>v.type==='factor'?[st(`${nl(rondaf(v.b*v.g,2))} : ${nl(v.b)} = ${nl(v.g)}`,v.g),st(`Controle: ${nl(rondaf(v.b*v.g*v.g,2))} : ${nl(rondaf(v.b*v.g,2))} = ${nl(v.g)}`,v.g)]:[st(`Groeifactor: ${nl(rondaf(v.b*v.g,2))} : ${nl(v.b)} = ${nl(v.g)}`,v.g),st(`Bij ${v.n}: ${nl(v.b)} × ${nl(v.g)}${SUP(v.n)} = ${nl(rondaf(v.b*v.g**v.n,2))}`,rondaf(v.b*v.g**v.n,2))],
  fouten:v=>{ const y=t=>rondaf(v.b*v.g**t,2); return v.type==='factor'?[[Math.abs(rondaf(y(1)-y(0),2)),'Dat is het verschil. Bij exponentiële groei deel je twee opeenvolgende waarden.'],[Math.abs(rondaf(v.g-1,2)),'Dat is de verandering als kommagetal. De groeifactor is nieuw : oud.']]:[[rondaf(y(3)+(v.n-3)*(y(3)-y(2)),2),'Je deed alsof er steeds hetzelfde bijkomt. Bij exponentiële groei vermenigvuldig je steeds.'],[rondaf(v.b*v.g*v.n,2),'Je moet '+v.n+' keer met '+nl(v.g)+' vermenigvuldigen, niet één keer met '+v.n+'.'],[y(v.n-1),'Tel de stappen vanaf 0.']].filter(x=>x[0]>=0) },
  anders:v=>`Kijk tussen twee kolommen: van ${nl(v.b)} naar ${nl(rondaf(v.b*v.g,2))} is × ${nl(v.g)}. Van ${nl(rondaf(v.b*v.g,2))} naar ${nl(rondaf(v.b*v.g*v.g,2))} ook. Dat is exponentieel.`,
  koppel:(v,r)=>({vraag:'Koppel elke tabel aan het soort groei.',paren:r.shuffle([['10, 20, 40, 80','× 2 per stap'],['10, 20, 30, 40','+ 10 per stap'],['80, 40, 20, 10','× 0,5 per stap'],['100, 110, 121, 133,1','× 1,1 per stap'],['100, 110, 120, 130','+ 10 per stap (vanaf 100)'],['50, 45, 40, 35','− 5 per stap']]).slice(0,4)})
});
L({id:'B6.snijpunt',niv:10,dom:'B',sub:'formules',naam:'Wanneer zijn twee abonnementen even duur?',rm:true,verwar:['B3.tweelijnen'],
  uitleg:'Het ene abonnement heeft een hoog vast bedrag en een lage prijs per keer, het andere andersom. Het verschil in vast bedrag wordt elke keer kleiner met het verschil per keer. Deel het ene verschil door het andere.',
  gen(r){ const x0=r.int(5,30),p2=r.pick([0,1,2,2.5,3]),d=r.pick([1,1.5,2,2.5,4,5]),a1=r.pick([0,5,10,15]); const c=r.pick([['een sportschool','bezoeken','per bezoek'],['een fietsverhuur','dagen','per dag'],['een streamingdienst met huurfilms','films','per film']]); return {x0,p1:p2+d,p2,a1,a2:a1+x0*d,c} },
  vraag:v=>`Bij ${v.c[0]} kies je uit twee abonnementen. A: ${eur(v.a1)} vast plus ${eur(v.p1,true)} ${v.c[2]}. B: ${eur(v.a2)} vast plus ${eur(v.p2,true)} ${v.c[2]}. Bij hoeveel ${v.c[1]} zijn A en B even duur?`,
  antw:v=>v.x0, eenheid:v=>v.c[1],
  stappen:v=>[st(`Verschil vast bedrag: ${nl(v.a2)} − ${nl(v.a1)} = ${nl(v.a2-v.a1)}`,v.a2-v.a1),st(`Verschil ${v.c[2]}: ${nl(v.p1)} − ${nl(v.p2)} = ${nl(v.p1-v.p2)}`,rondaf(v.p1-v.p2,2)),st(`${nl(v.a2-v.a1)} : ${nl(v.p1-v.p2)} = ${v.x0}`,v.x0)],
  fouten:v=>[[v.a2-v.a1,'Dat is het verschil in vast bedrag. Deel nog door het verschil per keer.'],[rondaf((v.a2-v.a1)/(v.p1+v.p2),2),'Deel door het verschil per keer, niet door de som.'],[rondaf(v.a2/v.p1,2),'Je moet de verschillen gebruiken, niet één abonnement.']],
  anders:v=>({tekst:'Maak een tabel en kijk wanneer de bedragen gelijk zijn.',tabel:{kop:[v.c[1],'A (€)','B (€)'],rijen:[0,Math.round(v.x0/2),v.x0,v.x0+5].map(x=>[x,nl(v.a1+v.p1*x),nl(v.a2+v.p2*x)])}})
});
L({id:'B6.gemhalen',niv:10,dom:'B',sub:'statistiek',naam:'Welk cijfer moet je halen?',rm:true,dec:1,verwar:['B5.gewogen'],
  uitleg:'Gemiddelde × aantal = totaal. Reken uit welk totaal je nodig hebt, trek af wat je al hebt: dat moet je nog halen.',
  gen(r){ let c,k,G,s,x; do{ k=r.int(2,4); c=Array.from({length:k},()=>r.int(40,85)/10); G=r.pick([5.5,6,6.5,7,7.5]); s=rondaf(c.reduce((a,b)=>a+b,0),1); x=rondaf(G*(k+1)-s,1) }while(x<5.5||x>9.5); return {c,k,G,s,x,vak:r.pick(CTX.vak)} }, // haalbaar cijfer, geen 1,7
  vraag:v=>`Voor ${v.vak} heb je ${v.k} cijfers: ${v.c.map(nl).slice(0,-1).join('; ')} en ${nl(v.c[v.k-1])}. Er komt nog één toets bij, die even zwaar telt. Welk cijfer moet je halen om precies een ${nl(v.G)} gemiddeld te staan?`,
  antw:v=>v.x,
  stappen:v=>[st(`Nodig totaal: ${nl(v.G)} × ${v.k+1} = ${nl(v.G*(v.k+1))}`,rondaf(v.G*(v.k+1),1)),st(`Je hebt al: ${v.c.map(nl).join(' + ')} = ${nl(v.s)}`,v.s),st(`Nog nodig: ${nl(v.G*(v.k+1))} − ${nl(v.s)} = ${nl(v.x)}`,v.x)],
  fouten:v=>[[v.G,'Dan kom je alleen op een '+nl(v.G)+' als je nu al precies '+nl(v.G)+' staat.'],[rondaf(2*v.G-v.s/v.k,1),'Je rekende alsof je huidige gemiddelde en het nieuwe cijfer even zwaar tellen. Je huidige gemiddelde telt '+v.k+' keer.'],[rondaf(v.G*v.k-v.s,1),'Na de nieuwe toets zijn er '+(v.k+1)+' cijfers, niet '+v.k+'.']].filter(x=>x[0]>0),
  anders:v=>`Stel je het gemiddelde voor als een "eerlijke verdeling" van punten. Voor ${v.k+1} cijfers van gemiddeld ${nl(v.G)} heb je ${nl(v.G*(v.k+1))} punten nodig. Hoeveel punten heb je al, en hoeveel mis je nog?`
});

// ===== Niveau 7 · 3F basis · ongeveer 5e klas =====
// ---------- Getallen ----------
L({id:'G7.wetnotrekenen',niv:11,dom:'G',sub:'bewerkingen',naam:'Rekenen met wetenschappelijke notatie',rm:true,verwar:['G6.wetnot'],
  uitleg:'Vermenigvuldigen: getallen vermenigvuldigen en exponenten optellen. (3 × 10⁴) × (5 × 10³) = 15 × 10⁷. Netjes schrijven (getal tussen 1 en 10): 1,5 × 10⁸.',
  gen(r){ const a=r.pick([1.5,2,2.5,3,4,5,6,8]),b=r.pick([2,3,4,5,1.2,2.5]),p=r.int(2,8),q=r.int(2,8); let m=rondaf(a*b,4),e=p+q; const schuif=m>=10; if(schuif){ m=rondaf(m/10,4); e++ } return {a,b,p,q,m,e,schuif,type:r.pick(['exp','getal'])} },
  vraag:v=>`Reken uit en schrijf in wetenschappelijke notatie: <b>(${wn(v.a,v.p)}) × (${wn(v.b,v.q)})</b>. ${v.type==='exp'?'Wat is de exponent?':'Welk getal staat vóór × 10<sup>…</sup>?'}`,
  antw:v=>v.type==='exp'?v.e:v.m,
  stappen:v=>[st(`Getallen: ${nl(v.a)} × ${nl(v.b)} = ${nl(v.a*v.b)}`,rondaf(v.a*v.b,4)),st(`Machten: 10${SUP(v.p)} × 10${SUP(v.q)} = 10${SUP(v.p+v.q)}`,v.p+v.q),st(v.schuif?`${nl(v.a*v.b)} × 10${SUP(v.p+v.q)} = ${wn(v.m,v.e)}`:`Uitkomst: ${wn(v.m,v.e)}`,v.type==='exp'?v.e:v.m)],
  fouten:v=>v.type==='exp'?[[v.p*v.q,'Bij vermenigvuldigen van machten van 10 tel je de exponenten op.'],...(v.schuif?[[v.p+v.q,`${nl(v.a*v.b)} ligt niet tussen 1 en 10. Schuif de komma: de exponent wordt één hoger.`]]:[[v.p+v.q+1,'Het getal ligt al tussen 1 en 10. Je hoeft de exponent niet aan te passen.']]),[v.e+1,'Tel de exponenten nog eens op.']]:[...(v.schuif?[[rondaf(v.a*v.b,4),'Het getal voor de macht moet tussen 1 en 10 liggen. Schuif de komma en maak de exponent één hoger.']]:[]),[rondaf(v.a+v.b,4),'De getallen vermenigvuldig je, je telt ze niet op.'],[rondaf(v.m*10,4),'Het getal moet tussen 1 en 10 liggen.']],
  anders:v=>`Haal de vermenigvuldiging uit elkaar: ${nl(v.a)} × ${nl(v.b)} × 10${SUP(v.p)} × 10${SUP(v.q)}. Tien tot de macht ${v.p} keer tien tot de macht ${v.q} zijn samen ${v.p+v.q} keer een factor tien.`
});
L({id:'G7.voorvoegsels',niv:11,dom:'G',sub:'getalbegrip',naam:'Kilo, mega, giga: grote opslag en bestanden',rm:true,dec:4,
  uitleg:'Kilo = 1000, mega = 1 000 000, giga = 1 000 000 000, tera = 10¹². Dus 1 GB = 1000 MB en 1 MB = 1000 kB. (Bij rekenen in de rekentoets gebruik je stappen van 1000.)',
  gen(r){ const t=r.pick(['om','om','passen']); if(t==='passen'){ const G=r.pick([16,32,64,128,256]),s=r.pick([3,4,4.5,6,7,25,45]); return {t,G,s,wat:s>10?'video’s':'foto’s'} }
    const [u1,u2,f]=r.pick([['GB','MB',1000],['TB','GB',1000],['MB','kB',1000],['GB','kB',1000000]]); const y=r.pick([0.25,0.5,1.2,2.5,3.75,4.5,0.08,6]); const omlaag=r.ja(); return omlaag?{t,van:u1,naar:u2,x:y,y:rondaf(y*f,6),f,omlaag}:{t,van:u2,naar:u1,x:rondaf(y*f,6),y,f,omlaag} },
  vraag:v=>v.t==='passen'?`Een telefoon heeft ${v.G} GB vrije ruimte. Je ${v.wat} zijn gemiddeld ${nl(v.s)} MB. Hoeveel ${v.wat} passen er (hele aantallen)?`:`Reken om: ${nl(v.x)} ${v.van} = … ${v.naar}`,
  antw:v=>v.t==='passen'?Math.floor(v.G*1000/v.s):v.y, eenheid:v=>v.t==='passen'?'':v.naar,
  stappen:v=>v.t==='passen'?[st(`${v.G} GB = ${nl(v.G*1000)} MB`,v.G*1000),st(`${nl(v.G*1000)} : ${nl(v.s)} = ${nl(rondaf(v.G*1000/v.s,2))}`,rondaf(v.G*1000/v.s,2)),st(`Hele ${v.wat}: ${Math.floor(v.G*1000/v.s)}`,Math.floor(v.G*1000/v.s))]:v.omlaag?[st(`1 ${v.van} = ${nl(v.f)} ${v.naar}`,v.f),st(`${nl(v.x)} × ${nl(v.f)} = ${nl(v.y)}`,v.y)]:[st(`1 ${v.naar} = ${nl(v.f)} ${v.van}`,v.f),st(`${nl(v.x)} : ${nl(v.f)} = ${nl(v.y)}`,v.y)],
  fouten:v=>v.t==='passen'?[[rondaf(v.G/v.s,2),'Reken eerst om naar dezelfde eenheid: GB naar MB.'],[Math.ceil(v.G*1000/v.s)===Math.floor(v.G*1000/v.s)?Math.floor(v.G*1000/v.s)+1:Math.ceil(v.G*1000/v.s),'Een half bestand past niet. Rond naar beneden af.'],[Math.floor(v.G*100/v.s),'1 GB = 1000 MB, niet 100.']]:v.omlaag?[[rondaf(v.x/v.f,8),'Naar een kleinere eenheid krijg je een groter getal.'],[rondaf(v.x*v.f/1000,6)||rondaf(v.x*10,4),'1 '+v.van+' = '+nl(v.f)+' '+v.naar+'.'],[rondaf(v.x*v.f*1000,6),'De stap is te groot.']]:[[rondaf(v.x*v.f,6),'Naar een grotere eenheid krijg je een kleiner getal.'],[rondaf(v.x/v.f*1000,6),'1 '+v.naar+' = '+nl(v.f)+' '+v.van+'.'],[rondaf(v.x/v.f/1000,9),'De stap is te groot.']],
  anders:v=>({tekst:'Het trapje: elke stap is × 1000.',tabel:{kop:['TB','GB','MB','kB'],rijen:[['1','1000','1 000 000','1 000 000 000']]}}),
  koppel:(v,r)=>({vraag:'Koppel wat even groot is.',paren:r.shuffle([['2,5 GB','2500 MB'],['0,5 TB','500 GB'],['750 kB','0,75 MB'],['4 GB','4 000 000 kB'],['1,2 MB','1200 kB'],['3 TB','3 000 000 MB']]).slice(0,4)})
});
L({id:'G7.negmachten',niv:11,dom:'G',sub:'negatief',naam:'Kleine getallen: negatieve exponenten',negatief:true,verwar:['G6.wetnot'],
  toon:(x,v)=>v.type==='exp'?(x<0?'−'+Math.abs(x):String(x)):nl(x,10),
  uitleg:'Kleine getallen schrijf je met een negatieve exponent. 0,0025 = 2,5 × 10⁻³: de komma schuift 3 plaatsen naar rechts tot achter het eerste cijfer dat geen 0 is.',
  gen(r){ return {m:r.pick([2,2.5,4,5,8,1.2,3.5]),n:r.int(2,6),type:r.pick(['getal','exp']),c:r.pick(['Een bacterie is','Een haar is','Een stofdeeltje is','Een laagje verf is'])} },
  vraag:v=>v.type==='getal'?`${v.c} ${wn(v.m,-v.n)} meter dik. Schrijf dat als kommagetal.`:`${v.c} ${nl(rondaf(v.m*10**-v.n,10),10)} meter dik. Je schrijft dat als ${nl(v.m)} × 10<sup>?</sup>. Wat is de exponent?`,
  antw:v=>v.type==='getal'?rondaf(v.m*10**-v.n,10):-v.n,
  stappen:v=>v.type==='getal'?[st(`10${SUP(-v.n)} = ${nl(10**-v.n,10)}`,rondaf(10**-v.n,10)),st(`${nl(v.m)} × ${nl(10**-v.n,10)} = ${nl(rondaf(v.m*10**-v.n,10),10)}`,rondaf(v.m*10**-v.n,10))]:[st(`De komma moet achter het eerste cijfer dat geen 0 is: ${nl(v.m)}`,v.m),st(`Dat is ${v.n} plaatsen naar rechts, dus exponent −${v.n}`,-v.n)],
  fouten:v=>v.type==='getal'?[[rondaf(v.m*10**-(v.n-1),10),`De komma schuift ${v.n} plaatsen naar links, niet ${v.n-1}.`],[rondaf(v.m*10**-(v.n+1),10),`De komma schuift ${v.n} plaatsen, niet ${v.n+1}.`],[rondaf(v.m*10**v.n,0),'Een negatieve exponent maakt het getal juist heel klein.']]:[[-(v.n-1),'Tel ook de stap over de 0 vóór de komma mee.'],[v.n,'Een klein getal (kleiner dan 1) heeft een negatieve exponent.'],[-(v.n+1),'Tel de plaatsen nog eens: tot achter het eerste cijfer dat geen 0 is.']],
  anders:v=>`10⁻¹ = 0,1; 10⁻² = 0,01; 10⁻³ = 0,001. Elke stap is delen door 10: de komma schuift één plaats naar links.`
});
L({id:'G7.ordegrootte',niv:11,dom:'G',sub:'getalbegrip',naam:'Hoeveel keer zo groot? (machten van 10)',rm:true,
  uitleg:'Delen in wetenschappelijke notatie: getallen delen en exponenten aftrekken. (6 × 10⁹) : (2 × 10⁶) = 3 × 10³ = 3000 keer zo groot.',
  gen(r){ const b=r.pick([1.5,2,2.5,3]),k=r.pick([1,2,3,4,5]),q=r.int(2,6),d=r.int(2,5); return {b,k,a:rondaf(b*k,2),q,p:q+d,d,c:r.pick([['Een datacenter verwerkt','berichten per dag, een schoolserver'],['Het aantal sterren in een melkwegstelsel is',', het aantal mensen in een stad is'],['Een virale video heeft','views, een gewone video heeft']])} },
  vraag:v=>`Getal A is ${wn(v.a,v.p)} en getal B is ${wn(v.b,v.q)}. Hoeveel keer zo groot is A als B?`,
  antw:v=>v.k*10**v.d,
  stappen:v=>[st(`Getallen: ${nl(v.a)} : ${nl(v.b)} = ${v.k}`,v.k),st(`Machten: 10${SUP(v.p)} : 10${SUP(v.q)} = 10${SUP(v.d)} = ${nl(10**v.d)}`,10**v.d),st(`${v.k} × ${nl(10**v.d)} = ${nl(v.k*10**v.d)}`,v.k*10**v.d)],
  fouten:v=>[[v.k*v.d,'10 tot de macht '+v.d+' is niet '+v.d+'. Het is een 1 met '+v.d+' nullen.'],[v.k*10**(v.d+1),'Trek de exponenten af: '+v.p+' − '+v.q+' = '+v.d+'.'],[v.k*10**(v.p+v.q),'Bij delen trek je de exponenten af.'],...(v.k>1?[[10**v.d,'Vergeet de getallen voor de macht niet: '+nl(v.a)+' : '+nl(v.b)+'.']]:[])],
  anders:v=>`Schrijf beide als gewoon getal: A = ${nl(rondaf(v.a*10**v.p,0))} en B = ${nl(rondaf(v.b*10**v.q,0))}. Tel het verschil in nullen.`
});
// ---------- Verhoudingen ----------
L({id:'V7.rentejaren',niv:11,dom:'V',sub:'groei',naam:'Na hoeveel jaar? (rente op rente)',rm:true,verwar:['V6.groeinperioden'],
  uitleg:'Wil je weten wanneer een bedrag een doel haalt, probeer dan met de groeifactor: begin × gⁿ. Verhoog n tot je over het doel heen gaat. Met de rekenmachine: telkens × g en tellen.',
  gen(r){ const b=r.pick([1000,2000,2500,5000]),p=r.pick([2,3,4,5,6,8]),f=r.pick([1.2,1.25,1.5,2]); const g=rondaf(1+p/100,4),doel=rondaf(b*f,2); let n=0,w=b; while(w<doel-1e-9){ w=w*g; n++ } return {b,p,g,doel,n,f,lin:Math.ceil(rondaf((doel-b)/(b*p/100),6))} },
  vraag:v=>`Je zet ${eur(v.b)} op een spaarrekening met ${nl(v.p)}% rente per jaar (rente op rente). Na hoeveel hele jaren staat er voor het eerst minstens ${eur(v.doel)} op?`,
  antw:v=>v.n, eenheid:'jaar',
  stappen:v=>[st(`Groeifactor: ${nl(v.g)}`,v.g),st(`Na ${v.n-1} jaar: ${nl(v.b)} × ${nl(v.g)}${SUP(v.n-1)} ≈ ${eur(v.b*v.g**(v.n-1))} (nog te weinig)`,rondaf(v.b*v.g**(v.n-1),2)),st(`Na ${v.n} jaar: ${nl(v.b)} × ${nl(v.g)}${SUP(v.n)} ≈ ${eur(v.b*v.g**v.n)}`,rondaf(v.b*v.g**v.n,2)),st(`Dus na ${v.n} jaar`,v.n)],
  fouten:v=>[[v.n-1,'Na '+(v.n-1)+' jaar is het nog net niet genoeg. Controleer met de rekenmachine.'],[v.lin,'Je rekende elk jaar met dezelfde rente. Maar je krijgt ook rente over de rente, dus het gaat sneller.'],[v.n+1,'Na '+v.n+' jaar is het al genoeg.']].filter(x=>x[0]>0),
  anders:v=>({tekst:'Maak een tabel en vermenigvuldig elk jaar met '+nl(v.g)+'.',tabel:{kop:['jaar','bedrag'],rijen:Array.from({length:Math.min(v.n+1,6)},(_,i)=>{ const j=i<5?i:v.n; return [j,eur(v.b*v.g**j)] })}})
});
L({id:'V7.index',niv:11,dom:'V',sub:'procent',naam:'Indexcijfers',rm:true,dec:2,verwar:['V7.procentpunt'],
  uitleg:'Een indexcijfer vergelijkt met een basisjaar, dat altijd 100 is. Index 112 betekent: 112% van de prijs in het basisjaar, dus 12% duurder.',
  gen(r){ const [d,P]=r.pick([['een bioscoopkaartje',r.pick([8,10,12])],['een liter melk',r.pick([1,1.2,1.5])],['een voetbalshirt',r.pick([50,60,80])],['een abonnement op een sportschool',r.pick([20,25,40])],['een ijsje',r.pick([2,2.5])]]),I=r.pick([104,108,110,112.5,115,120,125,96,90]); return {P,I,N:rondaf(P*I/100,2),type:r.pick(['prijs','index']),j:r.pick([[2015,2024],[2020,2025],[2010,2023]]),d} }, // prijs past bij het product
  vraag:v=>v.type==='prijs'?`In ${v.j[0]} (index = 100) kostte ${v.d} ${eur(v.P,true)}. In ${v.j[1]} is het indexcijfer ${nl(v.I)}. Wat kost het in ${v.j[1]}?`:`In ${v.j[0]} (index = 100) kostte ${v.d} ${eur(v.P,true)}. In ${v.j[1]} kost het ${eur(v.N,true)}. Wat is het indexcijfer in ${v.j[1]}?`,
  antw:v=>v.type==='prijs'?v.N:v.I, eenheid:v=>v.type==='prijs'?'€':'',
  stappen:v=>v.type==='prijs'?[st(`Index ${nl(v.I)} = ${nl(v.I)}% van de prijs in ${v.j[0]}`,v.I),st(`${nl(v.I/100)} × ${nl(v.P)} = ${eur(v.N,true)}`,v.N)]:[st(`Nieuw : oud = ${nl(v.N)} : ${nl(v.P)} = ${nl(v.I/100)}`,rondaf(v.I/100,4)),st(`× 100 = index ${nl(v.I)}`,v.I)],
  fouten:v=>v.type==='prijs'?[[rondaf(Math.abs(v.P*(v.I-100)/100),2),'Dat is alleen de verandering. Het indexcijfer geeft de hele nieuwe prijs.'],[rondaf(v.P+v.I-100,2),'Een indexcijfer is een percentage, geen bedrag in euro.'],[rondaf(v.P*100/v.I,2),'Je deelde door de index. Hoger indexcijfer = hogere prijs.']]:[[rondaf(Math.abs(v.I-100),1),'Dat is de procentuele verandering. Het indexcijfer is de nieuwe prijs als percentage van de oude.'],[rondaf(100*v.P/v.N,1),'Je deelde oud door nieuw. Het moet nieuw : oud.']],
  anders:v=>({tekst:'Zet het in een verhoudingstabel: het basisjaar is 100.',tabel:{kop:['index','prijs (€)'],rijen:[['100',nl(v.P)],[v.type==='prijs'?nl(v.I):'?',v.type==='prijs'?'?':nl(v.N)]]}}),
  tabel:v=>({kop:['Index','Prijs (€)'],rijen:[[100,v.P],[v.I,v.N]],leeg:[v.type==='prijs'?[1,1]:[1,0]]})
});
L({id:'V7.procentpunt',niv:11,dom:'V',sub:'pverandering',naam:'Procent of procentpunt?',rm:true,dec:1,verwar:['V4.procentverandering'],
  uitleg:'Gaat een percentage van 40% naar 50%, dan is dat 10 procentpunt meer (gewoon het verschil). Maar het is een stijging van 25% (10 is 25% van 40).',
  gen(r){ const a=r.pick([20,25,40,50,60,80]); let d; do{ d=r.pick([5,10,15,20]) }while(a+d>100); return {a,b:a+d,d,type:r.pick(['pp','pct']),c:r.pick(['Het percentage leerlingen dat met de fiets naar school komt','De opkomst bij de leerlingenraadverkiezing','Het slagingspercentage van de school','Het percentage jongeren met een bijbaan'])} },
  vraag:v=>`${v.c} stijgt van ${v.a}% naar ${v.b}%. ${v.type==='pp'?'Met hoeveel procentpunt is het gestegen?':'Met hoeveel procent is het gestegen? Rond af op 1 decimaal.'}`,
  antw:v=>v.type==='pp'?v.d:rondaf(v.d/v.a*100,1), eenheid:v=>v.type==='pp'?'procentpunt':'%',
  stappen:v=>v.type==='pp'?[st(`Verschil: ${v.b} − ${v.a} = ${v.d} procentpunt`,v.d)]:[st(`Verschil: ${v.b} − ${v.a} = ${v.d} procentpunt`,v.d),st(`Ten opzichte van de oude waarde: ${v.d} : ${v.a} × 100 = ${nl(rondaf(v.d/v.a*100,1))}%`,rondaf(v.d/v.a*100,1))],
  fouten:v=>v.type==='pp'?[[rondaf(v.d/v.a*100,1),'Dat is de procentuele stijging. Procentpunt is gewoon het verschil tussen de percentages.'],[v.b,'Dat is het nieuwe percentage.']]:[[v.d,'Dat is het verschil in procentpunten. Voor de procentuele stijging deel je door de oude waarde.'],[rondaf(v.d/v.b*100,1),'Deel door de oude waarde, niet door de nieuwe.'],[rondaf(v.b/v.a*100,1),'Dat is het nieuwe percentage van de oude waarde. Trek er nog 100 vanaf.']],
  anders:v=>`Doe alsof het geen percentages zijn maar aantallen: van ${v.a} naar ${v.b} leerlingen. Er komen er ${v.d} bij (procentpunten). Dat is ${nl(rondaf(v.d/v.a*100,1))}% van de ${v.a} die er al waren.`,
  sab:v=>({intro:`${v.c} ging van ${v.a}% naar ${v.b}%. Een nieuwssite schrijft over een "stijging van ${v.d}%". Noor controleert het.`,stappen:[`Het oude percentage is ${v.a}%, het nieuwe ${v.b}%.`,`${v.b} − ${v.a} = ${v.d}, dus het steeg met ${v.d}%.`,`De nieuwssite heeft gelijk.`],fout:1,juist:rondaf(v.d/v.a*100,1),check:v.d,eenheid:'%',vraag:'Met hoeveel procent steeg het echt (1 decimaal)?',uitleg:'Het verschil tussen twee percentages heet procentpunt. De procentuele stijging reken je uit ten opzichte van de oude waarde.',goed:[`${v.d} procentpunt`,`${v.d} : ${v.a} × 100 = ${nl(rondaf(v.d/v.a*100,1))}%`]})
});
L({id:'V7.terugfactor',niv:11,dom:'V',sub:'groei',naam:'Terugrekenen bij groei over jaren',rm:true,verwar:['V4.terugrekenen','V6.groeinperioden'],
  uitleg:'Ken je de waarde ná een aantal jaren groei, dan deel je door de groeifactor tot de macht het aantal jaren. Let op: delen door 1,04 is iets anders dan keer 0,96.',
  gen(r){ const t=r.pick(['huis','sparen','fiets']); const D={huis:{b:r.pick([200000,250000,300000,350000]),p:r.pick([3,4,5,6]),up:true,n:r.int(3,6),zin:'Een huis is nu {W} waard. De waarde steeg {n} jaar lang met {p}% per jaar. Wat was het huis {n} jaar geleden waard (op hele euro’s)?',d:0},
    sparen:{b:r.pick([800,1000,1500,2000]),p:r.pick([2,2.5,3,4]),up:true,n:r.int(3,8),zin:'Na {n} jaar met {p}% rente per jaar (rente op rente) staat er {W} op je rekening. Hoeveel heb je erop gezet?',d:2},
    fiets:{b:r.pick([1200,1500,2000,2500]),p:r.pick([10,15,20]),up:false,n:r.int(2,4),zin:'Een e-bike is nu {W} waard. De waarde daalde {n} jaar lang met {p}% per jaar. Wat kostte hij nieuw?',d:2}}[t];
    const g=rondaf(D.up?1+D.p/100:1-D.p/100,4); return {t,...D,g,W:rondaf(D.b*g**D.n,2)} },
  vraag:v=>v.zin.replace('{W}',eur(v.W,true)).replace(/\{n\}/g,v.n).replace('{p}',nl(v.p)),
  antw:v=>rondaf(v.W/v.g**v.n,v.d), eenheid:'€',
  stappen:v=>[st(`Groeifactor: ${nl(v.g)}`,v.g),st(`${nl(v.g)}${SUP(v.n)} ≈ ${nl(rondaf(v.g**v.n,4))}`,rondaf(v.g**v.n,4)),st(`${nl(v.W)} : ${nl(rondaf(v.g**v.n,4))} ≈ ${eur(rondaf(v.W/v.g**v.n,v.d))}`,rondaf(v.W/v.g**v.n,v.d))],
  fouten:v=>[[rondaf(v.W*(v.up?1-v.p/100:1+v.p/100)**v.n,v.d),`Je vermenigvuldigde met ${nl(v.up?1-v.p/100:1+v.p/100)}. Maar het omgekeerde van × ${nl(v.g)} is : ${nl(v.g)}.`],[rondaf(v.W*(1-(v.up?1:-1)*v.n*v.p/100),v.d),'Je haalde '+v.n+' keer hetzelfde percentage van het eindbedrag af. Reken met de groeifactor.'],[rondaf(v.W/(v.g*v.n),v.d),'Deel door de groeifactor tot de macht '+v.n+', niet door groeifactor × '+v.n+'.']],
  anders:v=>`Vooruit is × ${nl(v.g)} per jaar, dus terug is : ${nl(v.g)} per jaar. Dat doe je ${v.n} keer: in één keer delen door ${nl(v.g)}${SUP(v.n)}.`,
  sab:v=>({intro:`Nu is het ${eur(v.W,true)}. Het ${v.up?'steeg':'daalde'} ${v.n} jaar lang met ${nl(v.p)}% per jaar. Daan rekent terug.`,stappen:[`Terug betekent het omgekeerde percentage.`,`De factor is ${nl(v.up?1-v.p/100:1+v.p/100)} per jaar.`,`${nl(v.W)} × ${nl(v.up?1-v.p/100:1+v.p/100)}${SUP(v.n)} ≈ ${eur(rondaf(v.W*(v.up?1-v.p/100:1+v.p/100)**v.n,v.d))}`],fout:1,juist:rondaf(v.W/v.g**v.n,v.d),check:rondaf(v.W*(v.up?1-v.p/100:1+v.p/100)**v.n,v.d),eenheid:'€',vraag:'Wat was de beginwaarde echt?'+(v.d===0?' (op hele euro’s)':' (op centen)'),uitleg:'Het percentage ging over de oude waarde. Terugrekenen doe je door te delen door de groeifactor, niet door met het omgekeerde percentage te vermenigvuldigen.',goed:[`Groeifactor ${nl(v.g)}`,`${nl(v.W)} : ${nl(v.g)}${SUP(v.n)} ≈ ${eur(rondaf(v.W/v.g**v.n,v.d))}`]})
});
// ---------- Meten en meetkunde ----------
L({id:'M7.gelijkvormig',niv:11,dom:'M',sub:'meetkunde',naam:'Gelijkvormigheid: schaduwen en foto’s',rm:true,verwar:['V3.schaal'],
  uitleg:'Bij gelijkvormige figuren worden alle lengtes met dezelfde factor vermenigvuldigd. Een paal van 2 m met een schaduw van 3 m: een boom met een schaduw van 18 m (6 keer zo lang) is ook 6 keer zo hoog.',
  gen(r){ const h1=r.pick([1.5,1.8,2]),s1=r.pick([1,1.2,2,2.5,3]),k=r.pick([4,5,6,8,10,12]); return {h1,s1,k,s2:rondaf(s1*k,2),h2:rondaf(h1*k,2),c:r.pick(['een boom','een flatgebouw','een lichtmast','de klimtoren'])} },
  vraag:v=>`Op dezelfde zonnige middag heeft een paal van ${nl(v.h1)} m een schaduw van ${nl(v.s1)} m. De schaduw van ${v.c} is ${nl(v.s2)} m. Hoe hoog is ${v.c.replace(/^een /,'de ').replace('de flatgebouw','het flatgebouw')}?`,
  antw:v=>v.h2, eenheid:'m',
  stappen:v=>[st(`Factor: ${nl(v.s2)} : ${nl(v.s1)} = ${v.k}`,v.k),st(`Hoogte: ${nl(v.h1)} × ${v.k} = ${nl(v.h2)} m`,v.h2)],
  fouten:v=>[[rondaf(v.h1+v.s2-v.s1,2),'Bij gelijkvormigheid vermenigvuldig je met een factor, je telt niet hetzelfde erbij op.'],[rondaf(v.s2*v.s1/v.h1,2),'Je zette de verhouding verkeerd om. Hoogte : schaduw is bij allebei hetzelfde.'],[v.s2,'Dat is de schaduw, niet de hoogte.']],
  anders:v=>({tekst:'Zet het in een verhoudingstabel: wat je met de schaduw doet, doe je ook met de hoogte.',tabel:{kop:['','paal','?'],rijen:[['schaduw (m)',nl(v.s1),nl(v.s2)],['hoogte (m)',nl(v.h1),'?']]}}),
  tabel:v=>({kop:['Schaduw (m)','Hoogte (m)'],rijen:[[v.s1,v.h1],[v.s2,v.h2]],leeg:[[1,1]]})
});
L({id:'M7.inhoudk3',niv:11,dom:'M',sub:'inhoud',naam:'Vergroten: wat gebeurt er met de inhoud?',dec:4,verwar:['M5.vergroten'],
  uitleg:'Worden alle lengtes k keer zo groot, dan wordt de oppervlakte k² keer zo groot en de inhoud k³ keer zo groot. Twee keer zo lang, breed en hoog = 2 × 2 × 2 = 8 keer zoveel inhoud.',
  gen(r){ const k=r.pick([2,3,4,1.5,0.5,10]); return {k,V:r.pick([20,40,50,100,250]),type:r.pick(['factor','inhoud']),c:r.pick(['Een beeldje','Een sieradendoosje','Een kaars','Een schaalmodel van een stadion'])} },
  vraag:v=>v.type==='factor'?`${v.c} wordt nagemaakt, maar alle lengtes worden ${nl(v.k)} keer zo groot. Hoeveel keer zo groot wordt de inhoud?`:`${v.c} heeft een inhoud van ${v.V} cm³. Er komt een versie waarbij alle lengtes ${nl(v.k)} keer zo groot zijn. Wat is de inhoud daarvan?`,
  antw:v=>v.type==='factor'?rondaf(v.k**3,4):rondaf(v.V*v.k**3,4), eenheid:v=>v.type==='factor'?'':cm3,
  stappen:v=>[st(`Lengtes × ${nl(v.k)}`,v.k),st(`Inhoud × ${nl(v.k)} × ${nl(v.k)} × ${nl(v.k)} = × ${nl(v.k**3)}`,rondaf(v.k**3,4)),...(v.type==='inhoud'?[st(`${v.V} × ${nl(v.k**3)} = ${nl(v.V*v.k**3)} cm³`,rondaf(v.V*v.k**3,4))]:[])],
  fouten:v=>{ const m=v.type==='factor'?1:v.V; return [[rondaf(m*v.k,4),'Lengte, breedte én hoogte worden allemaal '+nl(v.k)+' keer zo groot.'],[rondaf(m*v.k*v.k,4),'Keer '+nl(v.k)+'² is voor oppervlakte. Inhoud heeft drie richtingen.'],[rondaf(m*3*v.k,4),'Het is '+nl(v.k)+' × '+nl(v.k)+' × '+nl(v.k)+', niet 3 × '+nl(v.k)+'.']] },
  anders:v=>`Denk aan blokjes. Een kubus met ribbe 1 is 1 blokje. Met ribbe ${nl(v.k)} passen er ${nl(v.k)} × ${nl(v.k)} × ${nl(v.k)} = ${nl(v.k**3)} van die blokjes in.`,
  koppel:(v,r)=>({vraag:'Koppel elke vergroting aan wat er gebeurt.',paren:r.shuffle([['lengtes × 2: oppervlakte','× 4'],['lengtes × 2: inhoud','× 8'],['lengtes × 3: oppervlakte','× 9'],['lengtes × 3: inhoud','× 27'],['lengtes × 10: inhoud','× 1000'],['lengtes × 10: oppervlakte','× 100']]).slice(0,4)})
});
L({id:'M7.piramide',niv:11,dom:'M',sub:'inhoud',naam:'Inhoud van een piramide',rm:true,verwar:['M6.prisma'],
  uitleg:'Inhoud piramide = ⅓ × oppervlakte grondvlak × hoogte. Een piramide past precies 3 keer in een balk met hetzelfde grondvlak en dezelfde hoogte.',
  gen(r){ let a,h; do{ a=r.pick([3,4,6,9,10,12]); h=r.pick([3,4,5,6,9,10,12]) }while((a*a*h)%3); return {a,h,c:r.pick([['Een glazen piramide bij een museum','m',m3],['Een tent in piramidevorm','m',m3],['Een kaars in de vorm van een piramide','cm',cm3],['Een doosje bonbons in piramidevorm','cm',cm3]])} },
  vraag:v=>`${v.c[0]} heeft een vierkant grondvlak met zijden van ${v.a} ${v.c[1]} en is ${v.h} ${v.c[1]} hoog. Wat is de inhoud?`,
  antw:v=>v.a*v.a*v.h/3, eenheid:v=>v.c[2],
  stappen:v=>[st(`Grondvlak: ${v.a} × ${v.a} = ${v.a*v.a}`,v.a*v.a),st(`× hoogte: ${v.a*v.a} × ${v.h} = ${v.a*v.a*v.h}`,v.a*v.a*v.h),st(`⅓ daarvan: ${v.a*v.a*v.h} : 3 = ${v.a*v.a*v.h/3} ${v.c[2]}`,v.a*v.a*v.h/3)],
  fouten:v=>[[v.a*v.a*v.h,'Je vergat ⅓. Dit is de inhoud van een balk.'],[v.a*v.a*v.h/2,'Een piramide is ⅓ van de balk, niet ½.'],[rondaf(v.a*v.h/3,2),'Het grondvlak is '+v.a+' × '+v.a+'.']],
  anders:v=>`Stel je een balk voor van ${v.a} × ${v.a} × ${v.h}. Daar gaan precies drie van deze piramides in.`,
  sab:v=>({intro:`${v.c[0]}: grondvlak ${v.a} bij ${v.a}, hoogte ${v.h}. Sanne rekent de inhoud uit.`,stappen:[`Inhoud = grondvlak × hoogte.`,`Grondvlak: ${v.a} × ${v.a} = ${v.a*v.a}`,`Inhoud: ${v.a*v.a} × ${v.h} = ${v.a*v.a*v.h} ${v.c[2]}`],fout:0,juist:v.a*v.a*v.h/3,check:v.a*v.a*v.h,eenheid:v.c[2],vraag:'Wat is de inhoud echt?',uitleg:'Grondvlak × hoogte geldt voor een balk of prisma. Een piramide loopt spits toe: daar komt ⅓ bij.',goed:[`⅓ × ${v.a*v.a} × ${v.h}`,`= ${v.a*v.a*v.h/3} ${v.c[2]}`]})
});
L({id:'M7.atletiekbaan',niv:11,dom:'M',sub:'oppervlak',naam:'Samengestelde figuren met cirkels',rm:true,dec:1,verwar:['M4.cirkel'],
  tol:v=>v.type==='opp'?Math.max(1,v.l*v.d*.004):.3,
  uitleg:'Een sportveld met twee halve cirkels aan de korte kanten = een rechthoek + één hele cirkel. Oppervlakte cirkel = π × r × r. Omtrek cirkel = π × diameter.',
  gen(r){ return {l:r.pick([80,84,100,110]),d:r.pick([40,50,60,70]),type:r.pick(['opp','omtrek']),c:r.pick(['Een atletiekveld','Een ijsbaan','Een skatepark','Een schoolplein'])} },
  vraag:v=>`${v.c} bestaat uit een rechthoek van ${v.l} m bij ${v.d} m met aan beide korte kanten een halve cirkel. ${v.type==='opp'?'Wat is de oppervlakte? Rond af op hele m².':'Hoe lang is de rand eromheen? Rond af op 1 decimaal.'}`,
  antw:v=>v.type==='opp'?rondaf(v.l*v.d+Math.PI*(v.d/2)**2,0):rondaf(2*v.l+Math.PI*v.d,1), eenheid:v=>v.type==='opp'?m2:'m',
  stappen:v=>v.type==='opp'?[st(`Rechthoek: ${v.l} × ${v.d} = ${v.l*v.d} m²`,v.l*v.d),st(`Twee halve cirkels = één cirkel met r = ${v.d/2}: π × ${v.d/2} × ${v.d/2} ≈ ${nl(rondaf(Math.PI*(v.d/2)**2,1))} m²`,rondaf(Math.PI*(v.d/2)**2,1)),st(`Samen ≈ ${nl(rondaf(v.l*v.d+Math.PI*(v.d/2)**2,0))} m²`,rondaf(v.l*v.d+Math.PI*(v.d/2)**2,0))]:[st(`Rechte stukken: 2 × ${v.l} = ${2*v.l} m`,2*v.l),st(`Twee halve cirkels = één omtrek: π × ${v.d} ≈ ${nl(rondaf(Math.PI*v.d,1))} m`,rondaf(Math.PI*v.d,1)),st(`Samen ≈ ${nl(rondaf(2*v.l+Math.PI*v.d,1))} m`,rondaf(2*v.l+Math.PI*v.d,1))],
  fouten:v=>v.type==='opp'?[[rondaf(v.l*v.d+Math.PI*v.d*v.d,0),'Je gebruikte de diameter als straal. De straal is de helft: '+v.d/2+' m.'],[rondaf(v.l*v.d+2*Math.PI*(v.d/2)**2,0),'Twee halve cirkels zijn samen één hele cirkel.'],[v.l*v.d,'Vergeet de halve cirkels niet.']]:[[rondaf(2*v.l+2*Math.PI*v.d,1),'Twee halve cirkelbogen zijn samen één hele omtrek.'],[2*v.l+2*v.d,'De bochten zijn rond. Gebruik π × diameter.'],[rondaf(2*v.l+Math.PI*v.d/2,1),'De omtrek van een cirkel is π × diameter, niet π × straal.']],
  anders:v=>`Schuif in gedachten de twee halve cirkels tegen elkaar: samen vormen ze één cirkel met diameter ${v.d} m. Wat overblijft is een rechthoek van ${v.l} bij ${v.d}.`
});
// ---------- Verbanden ----------
L({id:'B7.expformule',niv:11,dom:'B',sub:'formules',naam:'Exponentiële formules gebruiken',rm:true,dec:1,verwar:['B6.exptabel','V6.groeinperioden'],
  uitleg:'In de formule N = b × gᵗ is b de beginwaarde (bij t = 0) en g de groeifactor per tijdseenheid. Reken eerst de macht uit, dan pas keer b.',
  gen(r){ const t=r.pick(['views','medicijn','bacterie']); const D={views:{b:r.pick([200,500,800]),g:r.pick([1.5,1.8,2,2.5]),t:r.int(3,6),L:'V',e:'dagen',zin:'Het aantal views van een filmpje is V = {b} × {g}<sup>t</sup>, met t in dagen. Hoeveel views zijn het na {t} dagen? Rond af op een heel getal.',d:0},
    medicijn:{b:r.pick([200,400,500]),g:r.pick([0.8,0.85,0.9,0.75]),t:r.int(3,8),L:'M',e:'uur',zin:'De hoeveelheid medicijn in je bloed is M = {b} × {g}<sup>t</sup> (in mg), met t in uren. Hoeveel mg is er na {t} uur? Rond af op 1 decimaal.',d:1},
    bacterie:{b:r.pick([50,100,250]),g:r.pick([1.2,1.3,1.4,3]),t:r.int(3,6),L:'B',e:'uur',zin:'Het aantal bacteriën is B = {b} × {g}<sup>t</sup>, met t in uren. Hoeveel bacteriën zijn er na {t} uur? Rond af op een heel getal.',d:0}}[t]; return {type:t,...D} },
  vraag:v=>v.zin.replace('{b}',v.b).replace('{g}',nl(v.g)).replace('{t}',v.t),
  antw:v=>rondaf(v.b*v.g**v.t,v.d),
  stappen:v=>[st(`Eerst de macht: ${nl(v.g)}${SUP(v.t)} ≈ ${nl(rondaf(v.g**v.t,4))}`,rondaf(v.g**v.t,4)),st(`Dan keer ${v.b}: ${v.b} × ${nl(rondaf(v.g**v.t,4))} ≈ ${nl(rondaf(v.b*v.g**v.t,v.d))}`,rondaf(v.b*v.g**v.t,v.d))],
  fouten:v=>[[rondaf(v.b*v.g*v.t,v.d),'Je vermenigvuldigde met '+v.t+'. Maar t is de exponent: '+v.t+' keer met '+nl(v.g)+' vermenigvuldigen.'],[rondaf((v.b*v.g)**v.t,v.d),'Je deed eerst '+v.b+' × '+nl(v.g)+' en daarna de macht. De macht hoort alleen bij '+nl(v.g)+'.'],[rondaf(v.b*v.g**(v.t-1),v.d),'Bij t = 0 heb je de beginwaarde. Tel de stappen vanaf 0.']].filter(x=>x[0]<1e9),
  anders:v=>({tekst:'Maak een tabel: elke tijdstap × '+nl(v.g)+'.',tabel:{kop:['t',v.L],rijen:Array.from({length:v.t+1},(_,i)=>[i,nl(rondaf(v.b*v.g**i,2))])}}),
  v3:v=>({vraag:`In de formule ${v.L} = ${v.b} × ${nl(v.g)}<sup>t</sup>: wat betekenen ${v.b} en ${nl(v.g)}?`,
    goed:`${v.b} is de hoeveelheid bij t = 0 (de beginwaarde). ${nl(v.g)} is de groeifactor: ${v.e==='dagen'?'elke dag':'elk uur'} wordt het ${nl(v.g)} keer zo veel, dus ${v.g>1?nl(rondaf((v.g-1)*100,2))+'% erbij':nl(rondaf((1-v.g)*100,2))+'% eraf'}.`,
    bijna:`${v.b} is de beginwaarde en ${nl(v.g)} is hoeveel er ${v.e==='dagen'?'elke dag':'elk uur'} bijkomt.`,
    fout:`${v.b} is het maximum en ${nl(v.g)} is het aantal ${v.e}.`,
    kijkwijzer:['Wordt het getal vóór × uitgelegd als beginwaarde bij t = 0?','Wordt de groeifactor uitgelegd als "keer zo veel per tijdstap"?','Wordt de groeifactor omgezet naar een percentage?']})
});
L({id:'B7.kwartielen',niv:11,dom:'B',sub:'statistiek',naam:'Kwartielen en spreiding',verwar:['B3.mediaan'],
  uitleg:'Zet de getallen op volgorde. De mediaan ligt in het midden. Het eerste kwartiel (Q1) is de mediaan van de onderste helft, het derde kwartiel (Q3) de mediaan van de bovenste helft. Kwartielafstand = Q3 − Q1.',
  gen(r){ const n=r.pick([7,11]); let x; do{ x=Array.from({length:n},()=>r.int(1,30)*5) }while(new Set(x).size<n-2); const s=[...x].sort((a,b)=>a-b); const h=(n-1)/2; const q1=s[(h-1)/2],q3=s[h+1+(h-1)/2]; return {n,x,s,med:s[h],q1,q3,type:r.pick(['iqr','q1','q3']),c:r.pick(['minuten dat leerlingen per dag gamen','minuten reistijd naar school','minuten dat leerlingen per dag sporten'])} },
  vraag:v=>`Bij ${v.n} leerlingen is het aantal ${v.c} gemeten: <b>${v.x.join(', ')}</b>. ${v.type==='iqr'?'Wat is de kwartielafstand?':v.type==='q1'?'Wat is het eerste kwartiel (Q1)?':'Wat is het derde kwartiel (Q3)?'}`,
  antw:v=>v.type==='iqr'?v.q3-v.q1:v.type==='q1'?v.q1:v.q3, eenheid:'minuten',
  stappen:v=>[st(`Op volgorde: ${v.s.join(', ')}`),st(`Mediaan (middelste): ${v.med}`,v.med),...(v.type==='q3'?[]:[st(`Q1 = middelste van de onderste helft: ${v.q1}`,v.q1)]),...(v.type==='q1'?[]:[st(`Q3 = middelste van de bovenste helft: ${v.q3}`,v.q3)]),...(v.type==='iqr'?[st(`Kwartielafstand: ${v.q3} − ${v.q1} = ${v.q3-v.q1}`,v.q3-v.q1)]:[])],
  fouten:v=>{ const h=(v.n-1)/2,o1=v.x[(h-1)/2],o3=v.x[h+1+(h-1)/2]; return v.type==='iqr'?[[v.s[v.n-1]-v.s[0],'Dat is de spreidingsbreedte (grootste − kleinste). Kwartielafstand is Q3 − Q1.'],[v.q3-v.med,'Je gebruikte de mediaan. Kwartielafstand is Q3 − Q1.'],[Math.abs(o3-o1),'Zet de getallen eerst op volgorde.']]:v.type==='q1'?[[o1,'Zet de getallen eerst op volgorde.'],[v.med,'Dat is de mediaan. Q1 is het midden van de onderste helft.'],[v.s[0],'Dat is het kleinste getal.']]:[[o3,'Zet de getallen eerst op volgorde.'],[v.med,'Dat is de mediaan. Q3 is het midden van de bovenste helft.'],[v.s[v.n-1],'Dat is het grootste getal.']] },
  anders:v=>`Schrijf de getallen op volgorde en zet een streep bij de mediaan. Links daarvan ${(v.n-1)/2} getallen, rechts ook. Van elk van die twee groepjes zoek je weer het middelste getal.`
});
L({id:'B7.omvormen',niv:11,dom:'B',sub:'formules',naam:'Formule omvormen',verwar:['B4.formuleterug'],
  uitleg:'Een formule omvormen doe je met de omgekeerde bewerkingen in de omgekeerde volgorde. K = 3 × u + 12: eerst × 3, dan + 12. Terug: eerst − 12, dan : 3. Dus u = (K − 12) : 3.',
  gen(r){ const [K,u,kw,uw]=r.pick([['K','u','de kosten in euro','het aantal uren'],['F','C','de temperatuur in °F','de temperatuur in °C'],['P','w','het aantal punten','het aantal gewonnen wedstrijden'],['H','d','de hoogte van een plant in cm','het aantal dagen']]); return {K,u,kw,uw,a:r.pick([2,3,4,5,1.5,2.5]),b:r.pick([6,8,10,12,15,20,32])} },
  vraag:v=>`Voor ${v.kw} geldt: <b>${v.K} = ${nl(v.a)} × ${v.u} + ${v.b}</b>, met ${v.u} = ${v.uw}. Welke formule geeft ${v.u} als je ${v.K} weet?`,
  opties:v=>[[`${v.u} = (${v.K} − ${v.b}) : ${nl(v.a)}`,true],[`${v.u} = ${v.K} : ${nl(v.a)} − ${v.b}`,false,'Eerst het vaste getal eraf, dan pas delen. Anders deel je het vaste getal ook.'],[`${v.u} = (${v.K} + ${v.b}) : ${nl(v.a)}`,false,'Het vaste getal moet eraf: je doet de omgekeerde bewerking.'],[`${v.u} = ${nl(v.a)} × ${v.K} − ${v.b}`,false,'Het omgekeerde van keer is delen.']],
  stappen:v=>[st(`Heen: ${v.u} → × ${nl(v.a)} → + ${v.b} → ${v.K}`),st(`Terug: ${v.K} → − ${v.b} → : ${nl(v.a)} → ${v.u}`),st(`Controle met ${v.u} = 4: ${v.K} = ${nl(v.a*4+v.b)} en (${nl(v.a*4+v.b)} − ${v.b}) : ${nl(v.a)} = 4`,4)],
  anders:v=>`Kies een getal en reken heen en terug. Neem ${v.u} = 10: dan is ${v.K} = ${nl(v.a*10+v.b)}. Welke formule maakt van ${nl(v.a*10+v.b)} weer 10?`,
  v3:v=>({vraag:`Leg uit hoe je ${v.K} = ${nl(v.a)} × ${v.u} + ${v.b} omvormt naar een formule voor ${v.u}.`,
    goed:`Bij de formule gaat ${v.u} eerst × ${nl(v.a)} en dan + ${v.b}. Terug doe je het omgekeerde in omgekeerde volgorde: eerst − ${v.b}, dan : ${nl(v.a)}. Dus ${v.u} = (${v.K} − ${v.b}) : ${nl(v.a)}.`,
    bijna:`Je doet het omgekeerde: : ${nl(v.a)} en − ${v.b}, dus ${v.u} = ${v.K} : ${nl(v.a)} − ${v.b}.`,
    fout:`Je zet de letters om: ${v.u} = ${nl(v.a)} × ${v.K} + ${v.b}.`,
    kijkwijzer:['Worden de omgekeerde bewerkingen gebruikt?','Staan ze in de omgekeerde volgorde (eerst − , dan :)?','Is gecontroleerd met een getal?']})
});
L({id:'B7.gemtoename',niv:11,dom:'B',sub:'grafieken',naam:'Gemiddelde toename per tijdseenheid',rm:true,verwar:['B5.helling'],
  uitleg:'Gemiddelde toename per jaar = (waarde aan het eind − waarde aan het begin) : aantal jaren ertussen. Let op: tel de jaren, niet de kolommen.',
  gen(r){ const j0=r.pick([2000,2005,2010]),st5=5; let y,i1,i2; do{ y=[r.int(20,60)*10]; for(let i=1;i<6;i++) y.push(y[i-1]+r.int(-2,8)*10); i1=r.int(0,3); i2=r.int(i1+2,5) }while(y[i2]<=y[i1]); return {j0,y,i1,i2,c:r.pick(['Aantal leden van een e-sportclub','Aantal bezoekers van een skatepark (per week)','Aantal laadpalen in een gemeente'])} },
  vraag:v=>`${v.c}:<div class="vtabel">${vtabelHtml(['Jaar','Aantal'],v.y.map((x,i)=>[v.j0+5*i,x]))}</div>Wat is de gemiddelde toename per jaar tussen ${v.j0+5*v.i1} en ${v.j0+5*v.i2}? Rond af op 2 decimalen.`,
  antw:v=>rondaf((v.y[v.i2]-v.y[v.i1])/(5*(v.i2-v.i1)),2),
  stappen:v=>[st(`Toename: ${v.y[v.i2]} − ${v.y[v.i1]} = ${v.y[v.i2]-v.y[v.i1]}`,v.y[v.i2]-v.y[v.i1]),st(`Aantal jaren: ${v.j0+5*v.i2} − ${v.j0+5*v.i1} = ${5*(v.i2-v.i1)}`,5*(v.i2-v.i1)),st(`${v.y[v.i2]-v.y[v.i1]} : ${5*(v.i2-v.i1)} ≈ ${nl(rondaf((v.y[v.i2]-v.y[v.i1])/(5*(v.i2-v.i1)),2))} per jaar`,rondaf((v.y[v.i2]-v.y[v.i1])/(5*(v.i2-v.i1)),2))],
  fouten:v=>[[v.y[v.i2]-v.y[v.i1],'Dat is de totale toename. Deel nog door het aantal jaren.'],[rondaf((v.y[v.i2]-v.y[v.i1])/(v.i2-v.i1),2),'Je deelde door het aantal stappen in de tabel. Elke stap is 5 jaar.'],[rondaf((v.y[v.i2]-v.y[v.i1])/(5*(v.i2-v.i1)+5),2),'Tel het aantal jaren ertussen: eindjaar − beginjaar.']],
  anders:v=>`Denk aan een trap: hoeveel ben je in totaal gestegen, en over hoeveel jaar? Verdeel de stijging eerlijk over die jaren.`
});

// ===== Niveau 8 · 3F eindniveau · bovenbouw havo/vwo =====
// ---------- Getallen ----------
L({id:'G8.perhoofd',niv:12,dom:'G',sub:'getalbegrip',naam:'Grote getallen per persoon',rm:true,verwar:['G7.ordegrootte'],
  uitleg:'Deel het totaal door het aantal mensen. In wetenschappelijke notatie: deel de getallen en trek de exponenten af. Controleer of de uitkomst realistisch is.',
  gen(r){ const c=r.pick([['In een land wordt per jaar','kg afval weggegooid','inwoners','kg per inwoner',[6,8,9],9,[1.5,2,1.8],7],['Een streamingdienst verwerkt per dag','minuten aan video','gebruikers','minuten per gebruiker',[3,4.5,6],9,[1.5,2,2.5],7],['Een land gebruikt per jaar','liter drinkwater','inwoners','liter per inwoner',[1.2,1.8,2.4],12,[1.5,2,1.2],7],['De gebruikers van een chat-app versturen samen per dag','berichten','gebruikers','berichten per gebruiker',[5,7.5,9],10,[2,2.5,5],8]]); const m1=r.pick(c[4]),m2=r.pick(c[6]); return {c,m1,p:c[5],m2,q:c[7],d:c[5]-c[7]} },
  vraag:v=>`${v.c[0]} ${wn(v.m1,v.p)} ${v.c[1]}. Er zijn ${wn(v.m2,v.q)} ${v.c[2]}. Hoeveel ${v.c[3]} is dat? Rond af op een heel getal.`,
  antw:v=>rondaf(v.m1/v.m2*10**v.d,0), eenheid:'',
  stappen:v=>[st(`Getallen: ${nl(v.m1)} : ${nl(v.m2)} ≈ ${nl(rondaf(v.m1/v.m2,4))}`,rondaf(v.m1/v.m2,4)),st(`Machten: 10${SUP(v.p)} : 10${SUP(v.q)} = 10${SUP(v.d)} = ${nl(10**v.d)}`,10**v.d),st(`${nl(rondaf(v.m1/v.m2,4))} × ${nl(10**v.d)} ≈ ${nl(rondaf(v.m1/v.m2*10**v.d,0))}`,rondaf(v.m1/v.m2*10**v.d,0))],
  fouten:v=>[[rondaf(v.m1/v.m2*10**(v.d-1),0),'Trek de exponenten precies af: '+v.p+' − '+v.q+' = '+v.d+'.'],[rondaf(v.m1/v.m2*10**(v.d+1),0),'Trek de exponenten precies af: '+v.p+' − '+v.q+' = '+v.d+'.'],[rondaf(v.m2/v.m1*10**v.d,0),'Je deelde de getallen in de verkeerde volgorde: totaal : aantal mensen.']],
  anders:v=>`Schrijf beide als gewoon getal en streep evenveel nullen weg: ${nl(rondaf(v.m1*10**v.p,0))} : ${nl(rondaf(v.m2*10**v.q,0))}.`
});
L({id:'G8.machtregels',niv:12,dom:'G',sub:'negatief',naam:'Rekenregels voor machten',negatief:true,verwar:['G7.wetnotrekenen'],
  uitleg:'Zelfde grondtal: vermenigvuldigen = exponenten optellen (2³ × 2⁴ = 2⁷), delen = exponenten aftrekken, macht van een macht = exponenten vermenigvuldigen ((10²)³ = 10⁶).',
  gen(r){ return {g:r.pick([2,3,10]),a:r.int(2,9),b:r.int(2,6),t:r.pick(['keer','deel','macht'])} },
  vraag:v=>`Schrijf als één macht van ${v.g}: <b>${v.t==='keer'?`${v.g}${SUP(v.a)} × ${v.g}${SUP(v.b)}`:v.t==='deel'?`${v.g}${SUP(v.a)} : ${v.g}${SUP(v.b)}`:`(${v.g}${SUP(v.a)})${SUP(v.b)}`}</b>. Wat is de exponent?`,
  antw:v=>v.t==='keer'?v.a+v.b:v.t==='deel'?v.a-v.b:v.a*v.b,
  toon:x=>x<0?'−'+nl(Math.abs(x)):nl(x),
  stappen:v=>v.t==='keer'?[st(`${v.a} factoren ${v.g} en nog ${v.b} factoren ${v.g}`),st(`Samen ${v.a} + ${v.b} = ${v.a+v.b} factoren`,v.a+v.b)]:v.t==='deel'?[st(`${v.b} factoren ${v.g} vallen weg tegen elkaar`),st(`Over: ${v.a} − ${v.b} = ${v.a-v.b}`,v.a-v.b)]:[st(`${v.b} keer ${v.g}${SUP(v.a)} met elkaar vermenigvuldigen`),st(`${v.b} × ${v.a} = ${v.a*v.b} factoren`,v.a*v.b)],
  fouten:v=>v.t==='keer'?[[v.a*v.b,'Bij vermenigvuldigen tel je de exponenten op.'],[v.a+v.b+1,'Tel de exponenten nog eens op.']]:v.t==='deel'?[[v.a+v.b,'Bij delen trek je de exponenten af.'],[rondaf(v.a/v.b,2),'Je deelt de exponenten niet, je trekt ze af.']]:[[v.a+v.b,'Bij een macht van een macht vermenigvuldig je de exponenten.'],[v.a**v.b>200?v.a*v.b+1:v.a**v.b,'Vermenigvuldig de exponenten: '+v.a+' × '+v.b+'.']],
  anders:v=>`Schrijf het uit. ${v.g}${SUP(2)} × ${v.g}${SUP(3)} = (${v.g}·${v.g}) × (${v.g}·${v.g}·${v.g}): dat zijn 5 factoren. Tel zo ook hier.`
});
L({id:'G8.samenwerken',niv:12,dom:'G',sub:'breuken',naam:'Rekenen met omgekeerden: samen werken',rm:true,dec:2,verwar:['G6.breukrekenen'],
  uitleg:'Doet A een klus in 3 uur, dan doet A per uur ⅓ van de klus. Samen per uur: ⅓ + ⅙ = ½ klus. Dan duurt de klus samen 1 : ½ = 2 uur. Samen is altijd sneller dan de snelste alleen.',
  gen(r){ const [a,b]=r.pick([[3,6],[4,12],[6,12],[10,15],[12,24],[20,30],[6,3],[10,40],[2,6],[5,20]]); const [n1,n2]=r.naam2(); return {a,b,f:a*b/(a+b),n1,n2,c:r.pick([['de folders voor de open dag vouwen','uur'],['het voetbalveld lijnen trekken','uur'],['met een tuinslang een zwembadje vullen','minuten'],['de kantine schoonmaken','uur']])} },
  vraag:v=>`${v.n1} kan ${v.c[0]} in ${v.a} ${v.c[1]}. ${v.n2} doet het alleen in ${v.b} ${v.c[1]}. Hoe lang duurt het als ze het samen doen?`,
  antw:v=>rondaf(v.f,2), eenheid:v=>v.c[1],
  stappen:v=>[st(`Per ${v.c[1]==='uur'?'uur':'minuut'}: ${v.n1} ${fr(1/v.a)}, ${v.n2} ${fr(1/v.b)} van de klus`),st(`Samen: ${fr(1/v.a)} + ${fr(1/v.b)} = ${fr(1/v.a+1/v.b)}`,rondaf(1/v.a+1/v.b,4)),st(`Tijd: 1 : ${fr(1/v.a+1/v.b)} = ${nl(v.f)} ${v.c[1]}`,rondaf(v.f,2))],
  fouten:v=>[[rondaf((v.a+v.b)/2,2),'Dat is het gemiddelde. Maar samen gaat het sneller dan allebei alleen.'],[v.a+v.b,'Samen werken duurt korter, niet langer.'],[Math.abs(v.b-v.a),'Je trok de tijden af. Werk met het deel van de klus per tijdseenheid.']],
  anders:v=>`Neem een handig aantal klussen: in ${v.a*v.b/ggd(v.a,v.b)} ${v.c[1]} doet ${v.n1} ${v.b/ggd(v.a,v.b)} klussen en ${v.n2} ${v.a/ggd(v.a,v.b)}. Samen ${(v.a+v.b)/ggd(v.a,v.b)} klussen in ${v.a*v.b/ggd(v.a,v.b)} ${v.c[1]}. Hoe lang voor één klus?`
});
L({id:'G8.afwijking',niv:12,dom:'G',sub:'getalbegrip',naam:'Hoeveel procent zat de schatting ernaast?',rm:true,dec:1,verwar:['V4.procentverandering'],
  uitleg:'Relatieve afwijking = (verschil tussen schatting en echte waarde) : echte waarde × 100%. Je deelt altijd door de echte waarde.',
  gen(r){ let w,s; do{ w=r.pick([400,500,800,1200,1500,2000,2500]); s=w+r.pick([-300,-200,-100,100,150,200,300,500]) }while(s<=0||Math.abs(Math.abs(s-w)/s-Math.abs(s-w)/w)<.002); return {w,s,c:r.pick(['het aantal bezoekers van het schoolfeest','het aantal snoepjes in een pot','het aantal views van de schoolvlog','het aantal deelnemers aan de sponsorloop'])} },
  vraag:v=>`Je schatte ${v.c} op ${nl(v.s)}. Het echte aantal was ${nl(v.w)}. Hoeveel procent zat je schatting ernaast? Rond af op 1 decimaal.`,
  antw:v=>rondaf(Math.abs(v.s-v.w)/v.w*100,1), eenheid:'%',
  stappen:v=>[st(`Verschil: ${Math.abs(v.s-v.w)}`,Math.abs(v.s-v.w)),st(`${Math.abs(v.s-v.w)} : ${nl(v.w)} × 100 = ${nl(rondaf(Math.abs(v.s-v.w)/v.w*100,1))}%`,rondaf(Math.abs(v.s-v.w)/v.w*100,1))],
  fouten:v=>[[rondaf(Math.abs(v.s-v.w)/v.s*100,1),'Je deelde door je schatting. Deel door de echte waarde.'],[Math.abs(v.s-v.w),'Dat is het verschil, geen percentage.'],[rondaf(v.s/v.w*100,1),'Dat is de schatting als percentage van de echte waarde. Hoeveel zit je ernaast?']],
  anders:v=>`De echte waarde is 100%. Hoeveel procent is het verschil (${Math.abs(v.s-v.w)}) daarvan?`
});
// ---------- Verhoudingen ----------
L({id:'V8.reeel',niv:12,dom:'V',sub:'groei',naam:'Reële groei: loon en inflatie',rm:true,dec:1,verwar:['V5.tweekortingen'],
  uitleg:'Stijgt je loon met 5% en de prijzen met 2%, dan kun je niet 3% meer kopen. Reken met factoren: 1,05 : 1,02 ≈ 1,029, dus ongeveer 2,9% meer koopkracht.',
  gen(r){ let a,b,x; do{ a=r.pick([3,4,5,6,8,10]); b=r.pick([2,3,4,6,8,12]); x=rondaf(((1+a/100)/(1+b/100)-1)*100,1) }while(a===b||x===a-b); return {a,b,x,c:r.pick(['Het loon van je bijbaan','Je zakgeld','Het minimumloon voor jongeren'])} },
  vraag:v=>`${v.c} stijgt met ${v.a}%. De prijzen stijgen in dezelfde tijd met ${v.b}% (inflatie). Met hoeveel procent ${v.a>v.b?'stijgt':'daalt'} wat je ervan kunt kopen? Rond af op 1 decimaal.`,
  antw:v=>Math.abs(v.x), eenheid:'%',
  stappen:v=>[st(`Factoren: ${nl(1+v.a/100)} en ${nl(1+v.b/100)}`,rondaf(1+v.a/100,4)),st(`${nl(1+v.a/100)} : ${nl(1+v.b/100)} ≈ ${nl(rondaf((1+v.a/100)/(1+v.b/100),4))}`,rondaf((1+v.a/100)/(1+v.b/100),4)),st(`Dat is ${nl(Math.abs(v.x))}% ${v.a>v.b?'erbij':'eraf'}`,Math.abs(v.x))],
  fouten:v=>[[Math.abs(v.a-v.b),'Je trok de percentages af. Dat is maar een benadering. Deel de groeifactoren.'],[rondaf(Math.abs((1+v.a/100)*(1-v.b/100)-1)*100,1),'Je vermenigvuldigde met '+nl(1-v.b/100)+'. Hogere prijzen betekent: delen door '+nl(1+v.b/100)+'.'],[rondaf(Math.abs((1+v.a/100)/(1+v.b/100))*100,1),'Dat is het nieuwe niveau. Trek er 100 vanaf.']].filter(x=>x[0]!==Math.abs(v.x)),
  anders:v=>`Stel: je verdiende € 100 en een product kostte € 1. Je kon er 100 kopen. Nu verdien je € ${100+v.a} en kost het € ${nl(1+v.b/100)}. Hoeveel kun je er nu kopen?`,
  sab:v=>({intro:`Loon +${v.a}%, prijzen +${v.b}%. Jesse rekent uit hoeveel je er echt op ${v.a>v.b?'vooruit':'achteruit'} gaat.`,stappen:[`Het loon gaat ${v.a}% omhoog.`,`De prijzen ${v.b}% omhoog.`,`${v.a} − ${v.b} = ${v.a-v.b}, dus ${Math.abs(v.a-v.b)}% ${v.a>v.b?'meer':'minder'} koopkracht.`],fout:2,juist:Math.abs(v.x),check:Math.abs(v.a-v.b),eenheid:'%',vraag:'Wat is de verandering echt (1 decimaal)?',uitleg:'Percentages van verschillende dingen mag je niet zomaar aftrekken. Deel de groeifactoren.',goed:[`${nl(1+v.a/100)} : ${nl(1+v.b/100)} ≈ ${nl(rondaf((1+v.a/100)/(1+v.b/100),4))}`,`${nl(Math.abs(v.x))}% ${v.a>v.b?'erbij':'eraf'}`]})
});
L({id:'V8.halvering',niv:12,dom:'V',sub:'groei',naam:'Halveringstijd',rm:true,verwar:['V7.terugfactor'],
  uitleg:'Bij een halveringstijd van 6 uur is er na 6 uur de helft over, na 12 uur een kwart, na 18 uur een achtste. Na k halveringstijden: begin × 0,5ᵏ.',
  gen(r){ const [s,h,e]=r.pick([['cafeïne in je bloed',5,'mg'],['een medicijn in je bloed',6,'mg'],['een radioactieve stof',8,'gram'],['een pijnstiller in je bloed',4,'mg']]); return {s,h,e,b:r.pick([80,160,200,240,400,800]),k:r.int(2,5),t:r.pick(['over','tijd'])} },
  vraag:v=>v.t==='over'?`De halveringstijd van ${v.s} is ${v.h} uur. Je begint met ${v.b} ${v.e}. Hoeveel is er na ${v.h*v.k} uur over?`:`De halveringstijd van ${v.s} is ${v.h} uur. Je begint met ${v.b} ${v.e}. Na hoeveel uur is er nog ${nl(v.b/2**v.k)} ${v.e} over?`,
  antw:v=>v.t==='over'?v.b/2**v.k:v.h*v.k, eenheid:v=>v.t==='over'?v.e:'uur',
  stappen:v=>v.t==='over'?[st(`Aantal halveringen: ${v.h*v.k} : ${v.h} = ${v.k}`,v.k),st(`${v.b} × 0,5${SUP(v.k)} = ${v.b} : ${2**v.k} = ${nl(v.b/2**v.k)} ${v.e}`,v.b/2**v.k)]:[st(`${v.b} → ${Array.from({length:v.k},(_,i)=>nl(v.b/2**(i+1))).join(' → ')}`),st(`Dat zijn ${v.k} halveringen`,v.k),st(`${v.k} × ${v.h} = ${v.k*v.h} uur`,v.k*v.h)],
  fouten:v=>v.t==='over'?[[v.b/(2*v.k),'Na '+v.k+' halveringen deel je door 2 × 2 × … ('+v.k+' keer), niet door 2 × '+v.k+'.'],[v.b/2**(v.k-1),'Tel het aantal halveringen: '+v.h*v.k+' : '+v.h+' = '+v.k+'.'],[v.b/2,'Na één halveringstijd is de helft over, maar het waren er '+v.k+'.']]:[[v.k,'Dat is het aantal halveringen. Elke halvering duurt '+v.h+' uur.'],[v.h*(v.k+1),'Tel de halveringen nog eens.'],[v.h*(v.k-1),'Tel de halveringen nog eens.']],
  anders:v=>({tekst:'Maak een tabel: elke '+v.h+' uur halveert de hoeveelheid.',tabel:{kop:['uur','over ('+v.e+')'],rijen:Array.from({length:v.k+1},(_,i)=>[i*v.h,nl(v.b/2**i)])}})
});
L({id:'V8.indexbasis',niv:12,dom:'V',sub:'procent',naam:'Indexcijfers met een ander basisjaar',rm:true,dec:1,verwar:['V7.index'],
  uitleg:'Wil je een ander basisjaar, dan deel je alle indexcijfers door het indexcijfer van het nieuwe basisjaar en vermenigvuldig je met 100.',
  gen(r){ let i1,i2; do{ i1=r.pick([105,110,112,115,120,125,130]); i2=r.pick([120,125,130,140,150,156,160,175]) }while(i2<=i1||rondaf(i2/i1*100,1)===i2-i1+100); return {i1,i2,j:[2015,2020,2025],c:r.pick(['De prijs van een bioscoopkaartje','De huurprijzen','De prijs van een treinkaartje'])} },
  vraag:v=>`${v.c}: indexcijfer ${v.j[0]} = 100, ${v.j[1]} = ${v.i1}, ${v.j[2]} = ${v.i2}. Je neemt ${v.j[1]} als nieuw basisjaar (= 100). Wat is dan het indexcijfer van ${v.j[2]}?`,
  antw:v=>rondaf(v.i2/v.i1*100,1),
  stappen:v=>[st(`${v.j[1]} wordt 100: deel door ${v.i1}`,v.i1),st(`${v.i2} : ${v.i1} × 100 ≈ ${nl(rondaf(v.i2/v.i1*100,1))}`,rondaf(v.i2/v.i1*100,1))],
  fouten:v=>[[v.i2-v.i1+100,'Je trok de verschillen af. Indexcijfers zijn verhoudingen: delen.'],[rondaf(v.i1/v.i2*100,1),'Je deelde omgekeerd. Nieuw jaar : basisjaar.'],[v.i2,'Dat is het oude indexcijfer.']],
  anders:v=>({tekst:'Een verhoudingstabel: maak van '+v.i1+' de 100.',tabel:{kop:['oud','nieuw'],rijen:[[String(v.i1),'100'],[String(v.i2),'?']]}}),
  tabel:v=>({kop:['Oude index','Nieuwe index'],rijen:[[v.i1,100],[v.i2,rondaf(v.i2/v.i1*100,1)]],leeg:[[1,1]]})
});
L({id:'V8.groeiperiode',niv:12,dom:'V',sub:'groei',naam:'Groei per maand en per jaar',rm:true,dec:2,verwar:['V6.groeinperioden'],
  uitleg:'Per maand 1% groei is per jaar niet 12%: het is 1,01¹² ≈ 1,127, dus 12,7%. Andersom: per jaar 10% is per maand 1,1^(1/12) ≈ 1,008, dus ongeveer 0,8%.',
  gen(r){ return r.ja()?{t:'jaar',p:r.pick([0.5,1,1.5,2,3])}:{t:'maand',p:r.pick([10,12,20,25,50])} },
  vraag:v=>v.t==='jaar'?`Het aantal volgers van een account groeit elke maand met ${nl(v.p)}%. Met hoeveel procent groeit het per jaar? Rond af op 2 decimalen.`:`Een bedrag groeit met ${v.p}% per jaar. Met welk percentage per maand komt dat overeen? Rond af op 2 decimalen.`,
  antw:v=>v.t==='jaar'?rondaf(((1+v.p/100)**12-1)*100,2):rondaf(((1+v.p/100)**(1/12)-1)*100,2), eenheid:'%',
  stappen:v=>v.t==='jaar'?[st(`Factor per maand: ${nl(1+v.p/100)}`,rondaf(1+v.p/100,4)),st(`Per jaar: ${nl(1+v.p/100)}¹² ≈ ${nl(rondaf((1+v.p/100)**12,4))}`,rondaf((1+v.p/100)**12,4)),st(`Dat is ${nl(rondaf(((1+v.p/100)**12-1)*100,2))}% per jaar`,rondaf(((1+v.p/100)**12-1)*100,2))]:[st(`Factor per jaar: ${nl(1+v.p/100)}`,rondaf(1+v.p/100,4)),st(`Per maand: ${nl(1+v.p/100)}^(1/12) ≈ ${nl(rondaf((1+v.p/100)**(1/12),5))}`,rondaf((1+v.p/100)**(1/12),5)),st(`Dat is ${nl(rondaf(((1+v.p/100)**(1/12)-1)*100,2))}% per maand`,rondaf(((1+v.p/100)**(1/12)-1)*100,2))],
  fouten:v=>v.t==='jaar'?[[rondaf(v.p*12,2),'Je vermenigvuldigde met 12. Maar elke maand groeit ook de groei van vorige maanden mee.'],[rondaf((1+v.p/100)**12*100,2),'Dat is het nieuwe niveau in procenten. Trek er 100 vanaf.']]:[[rondaf(v.p/12,2),'Je deelde door 12. Omdat de groei elke maand meegroeit, is het per maand iets minder.'],[rondaf((1+v.p/100)**(1/12)*100,2),'Dat is het nieuwe niveau in procenten. Trek er 100 vanaf.']],
  anders:v=>v.t==='jaar'?`Vermenigvuldig 12 keer met ${nl(1+v.p/100)} op de rekenmachine (of gebruik de knop xʸ met exponent 12).`:`Zoek de factor die 12 keer met zichzelf vermenigvuldigd ${nl(1+v.p/100)} geeft. Op de rekenmachine: ${nl(1+v.p/100)} xʸ (1 : 12).`
});
// ---------- Meten en meetkunde ----------
L({id:'M8.verbruik',niv:12,dom:'M',sub:'eenheden',naam:'Brandstofverbruik en kosten',rm:true,verwar:['V3.prijsvgl'],
  uitleg:'"1 op 16" betekent 16 km met 1 liter. Liters per 100 km = 100 : 16 = 6,25. Kosten van een rit: (afstand : 100) × verbruik × prijs per liter.',
  gen(r){ const t=r.pick(['l100','kosten','kosten']); return t==='l100'?{t,op:r.pick([10,12.5,16,20,25])}:{t,d:r.pick([150,240,300,450,600]),l:r.pick([5,6,6.5,7,8]),p:r.pick([1.9,2,2.1,2.2])} },
  vraag:v=>v.t==='l100'?`Een scooter rijdt 1 op ${nl(v.op)}. Hoeveel liter is dat per 100 km?`:`Je rijdt met je ouders ${v.d} km naar een festival. De auto verbruikt ${nl(v.l)} liter per 100 km. Benzine kost ${eur(v.p,true)} per liter. Wat kost de benzine voor de heenreis?`,
  antw:v=>v.t==='l100'?rondaf(100/v.op,2):rondaf(v.d/100*v.l*v.p,2), eenheid:v=>v.t==='l100'?'liter':'€',
  stappen:v=>v.t==='l100'?[st(`1 liter = ${nl(v.op)} km`,v.op),st(`100 km: 100 : ${nl(v.op)} = ${nl(rondaf(100/v.op,2))} liter`,rondaf(100/v.op,2))]:[st(`Liters: ${v.d} : 100 × ${nl(v.l)} = ${nl(v.d/100*v.l)} liter`,rondaf(v.d/100*v.l,2)),st(`Kosten: ${nl(v.d/100*v.l)} × ${nl(v.p)} = ${eur(v.d/100*v.l*v.p,true)}`,rondaf(v.d/100*v.l*v.p,2))],
  fouten:v=>v.t==='l100'?[[rondaf(v.op/100,4),'Je deelde omgekeerd. Hoeveel liter heb je nodig voor 100 km?'],[100*v.op,'Dat zijn km, geen liters.']]:[[rondaf(v.d*v.l*v.p,2),'Het verbruik is per 100 km. Deel de afstand eerst door 100.'],[rondaf(v.d/100*v.l,2),'Dat zijn de liters. Vermenigvuldig nog met de prijs.'],[rondaf(v.d/v.l*v.p,2),'Je rekende alsof de auto 1 op '+nl(v.l)+' rijdt. Het is '+nl(v.l)+' liter per 100 km.']],
  anders:v=>({tekst:'Verhoudingstabel van km naar liter:',tabel:v.t==='l100'?{kop:['km','liter'],rijen:[[nl(v.op),'1'],['100','?']]}:{kop:['km','liter'],rijen:[['100',nl(v.l)],[String(v.d),'?']]}})
});
L({id:'M8.dichtheid',niv:12,dom:'M',sub:'inhoud',naam:'Dichtheid: massa uit volume',rm:true,dec:3,verwar:['M2.inhoud'],
  uitleg:'Dichtheid zegt hoeveel gram 1 cm³ van een stof weegt. Massa = dichtheid × volume. 1 kg = 1000 g.',
  gen(r){ const [s,dh]=r.pick([['aluminium',2.7],['ijzer',7.9],['eikenhout',0.7],['ijs',0.92],['beton',2.4]]); return {s,dh,l:r.pick([5,10,20,25]),b:r.pick([4,5,10]),h:r.pick([2,4,5,10])} },
  vraag:v=>`Een blok ${v.s} is ${v.l} cm lang, ${v.b} cm breed en ${v.h} cm hoog. De dichtheid van ${v.s} is ${nl(v.dh)} g/cm³. Hoeveel kg weegt het blok?`,
  antw:v=>rondaf(v.dh*v.l*v.b*v.h/1000,3), eenheid:'kg',
  stappen:v=>[st(`Volume: ${v.l} × ${v.b} × ${v.h} = ${v.l*v.b*v.h} cm³`,v.l*v.b*v.h),st(`Massa: ${nl(v.dh)} × ${v.l*v.b*v.h} = ${nl(v.dh*v.l*v.b*v.h)} g`,rondaf(v.dh*v.l*v.b*v.h,2)),st(`= ${nl(v.dh*v.l*v.b*v.h/1000)} kg`,rondaf(v.dh*v.l*v.b*v.h/1000,3))],
  fouten:v=>[[rondaf(v.dh*v.l*v.b*v.h,2),'Dat zijn grammen. Deel door 1000 voor kg.'],[rondaf(v.l*v.b*v.h/v.dh/1000,3),'Massa = dichtheid × volume, niet volume : dichtheid.'],[rondaf(v.l*v.b*v.h/1000,3),'Je vergat de dichtheid. Niet elke stof weegt 1 g per cm³ (dat geldt alleen voor water).']],
  anders:v=>`Elk blokje van 1 cm³ weegt ${nl(v.dh)} g. Hoeveel van die blokjes zitten er in het blok?`
});
L({id:'M8.zwembad',niv:12,dom:'M',sub:'inhoud',naam:'Inhoud van samengestelde ruimtes',rm:true,verwar:['M6.prisma'],
  uitleg:'Splits een ingewikkelde vorm in delen waarvan je de inhoud kunt berekenen, en tel ze op. Let op de eenheid: 1 m³ = 1000 liter.',
  gen(r){ let a,b; do{ a=r.pick([5,8,10,12]); b=r.pick([5,8,10,15]) }while(a===b); return {a,b,w:r.pick([4,5,6,8]),d1:r.pick([0.8,1,1.2]),d2:r.pick([1.8,2,2.5,3])} },
  vraag:v=>`Een zwembad is ${v.w} m breed. Het ondiepe deel is ${v.a} m lang en ${nl(v.d1)} m diep, het diepe deel is ${v.b} m lang en ${nl(v.d2)} m diep (beide met een vlakke bodem). Hoeveel liter water gaat erin?`,
  antw:v=>rondaf(v.w*(v.a*v.d1+v.b*v.d2)*1000,0), eenheid:'liter',
  stappen:v=>[st(`Ondiep: ${v.a} × ${v.w} × ${nl(v.d1)} = ${nl(v.a*v.w*v.d1)} m³`,rondaf(v.a*v.w*v.d1,2)),st(`Diep: ${v.b} × ${v.w} × ${nl(v.d2)} = ${nl(v.b*v.w*v.d2)} m³`,rondaf(v.b*v.w*v.d2,2)),st(`Samen ${nl(v.w*(v.a*v.d1+v.b*v.d2))} m³ = ${nl(rondaf(v.w*(v.a*v.d1+v.b*v.d2)*1000,0))} liter`,rondaf(v.w*(v.a*v.d1+v.b*v.d2)*1000,0))],
  fouten:v=>[[rondaf(v.w*(v.a*v.d1+v.b*v.d2),2),'Dat zijn m³. 1 m³ = 1000 liter.'],[rondaf(v.w*(v.a+v.b)*v.d2*1000,0),'Niet het hele bad is diep.'],[rondaf(v.w*(v.a+v.b)*(v.d1+v.d2)/2*1000,0),'Je nam de gemiddelde diepte, maar de delen zijn niet even lang.']],
  anders:v=>`Teken het bad van opzij: twee rechthoeken naast elkaar. Elk deel is een balk.`
});
L({id:'M8.maquette',niv:12,dom:'M',sub:'meetkunde',naam:'Schaalmodellen: inhoud omrekenen',rm:true,dec:3,verwar:['M7.inhoudk3'],
  uitleg:'Bij schaal 1 : k is elke lengte in het echt k keer zo groot, dus de inhoud k × k × k = k³ keer zo groot. Reken daarna om: 1 m³ = 1 000 000 cm³.',
  gen(r){ return {k:r.pick([10,20,50,100]),V:r.pick([120,240,500,800,1600,2400]),c:r.pick(['een gebouw','een silo','een sporthal','een tribune'])} },
  vraag:v=>`Een maquette van ${v.c} heeft schaal 1 : ${v.k}. De maquette heeft een inhoud van ${nl(v.V)} cm³. Hoeveel m³ is de echte inhoud?`,
  antw:v=>rondaf(v.V*v.k**3/1e6,3), eenheid:m3,
  stappen:v=>[st(`Inhoudsfactor: ${v.k}³ = ${nl(v.k**3)}`,v.k**3),st(`Echt: ${nl(v.V)} × ${nl(v.k**3)} = ${nl(v.V*v.k**3)} cm³`,v.V*v.k**3),st(`: 1 000 000 = ${nl(rondaf(v.V*v.k**3/1e6,3))} m³`,rondaf(v.V*v.k**3/1e6,3))],
  fouten:v=>[[rondaf(v.V*v.k/1e6,6),'Je gebruikte de schaal één keer. Inhoud heeft drie richtingen: k³.'],[rondaf(v.V*v.k**2/1e6,5),'k² is voor oppervlakte. Inhoud gaat met k³.'],[rondaf(v.V*v.k**3/1000,3),'1 m³ = 1 000 000 cm³, niet 1000.']],
  anders:v=>`Een blokje van 1 cm³ in de maquette is in het echt ${v.k} cm × ${v.k} cm × ${v.k} cm = ${nl(v.k**3)} cm³.`
});
// ---------- Verbanden ----------
L({id:'B8.breakeven',niv:12,dom:'B',sub:'formules',naam:'Break-even: vanaf wanneer winst?',rm:true,verwar:['B6.snijpunt'],
  uitleg:'Winst = opbrengst − kosten. Per verkocht stuk verdien je (verkoopprijs − inkoopprijs). De vaste kosten moet je eerst terugverdienen: aantal = vaste kosten : winst per stuk.',
  gen(r){ let F,p,k,q; do{ p=r.pick([10,12,15,20,25]); k=r.pick([4,5,6,8,10]); q=r.int(20,80); F=(p-k)*q }while(p<=k||F>2000); return {F,p,k,q,t:r.pick(['be','winst']),n:q+r.pick([10,20,30]),c:r.pick([['hoodies met het schoollogo','hoodie'],['T-shirts voor de sponsorloop','shirt'],['kaarten voor het schoolfeest','kaart']])} },
  vraag:v=>`De leerlingenraad verkoopt ${v.c[0]}. De vaste kosten (ontwerp, kraam) zijn ${eur(v.F)}. ${v.c[1]==='shirt'?'Elk':'Elke'} ${v.c[1]} kost ${eur(v.k)} en wordt verkocht voor ${eur(v.p)}. ${v.t==='be'?'Hoeveel moeten er verkocht worden om quitte te spelen?':`Wat is de winst als er ${v.n} verkocht worden?`}`,
  antw:v=>v.t==='be'?v.q:(v.p-v.k)*v.n-v.F, eenheid:v=>v.t==='be'?'':'€',
  stappen:v=>v.t==='be'?[st(`Winst per ${v.c[1]}: ${v.p} − ${v.k} = ${v.p-v.k}`,v.p-v.k),st(`${v.F} : ${v.p-v.k} = ${v.q}`,v.q)]:[st(`Winst per ${v.c[1]}: ${v.p} − ${v.k} = ${v.p-v.k}`,v.p-v.k),st(`${v.n} × ${v.p-v.k} = ${(v.p-v.k)*v.n}`,(v.p-v.k)*v.n),st(`Min vaste kosten: ${(v.p-v.k)*v.n} − ${v.F} = ${eur((v.p-v.k)*v.n-v.F)}`,(v.p-v.k)*v.n-v.F)],
  fouten:v=>v.t==='be'?[[rondaf(v.F/v.p,2),'Je deelde door de verkoopprijs. Elke '+v.c[1]+' kost ook geld: gebruik de winst per stuk.'],[rondaf(v.F/v.k,2),'Deel door de winst per stuk, niet door de inkoopprijs.']]:[[(v.p-v.k)*v.n,'Je vergat de vaste kosten.'],[v.p*v.n-v.F,'Je vergat de inkoopprijs per stuk.'],[v.p*v.n-v.k*v.n-v.F+v.F*2>0?v.p*v.n-v.k-v.F:0,'De inkoopprijs geldt voor elk stuk.']].filter(x=>x[0]>0),
  anders:v=>({tekst:'Maak een tabel met opbrengst en kosten.',tabel:{kop:['aantal','opbrengst','kosten','winst'],rijen:[0,Math.round(v.q/2),v.q,v.q+20].map(q=>[q,eur(v.p*q),eur(v.F+v.k*q),eur(v.p*q-v.F-v.k*q)])}})
});
L({id:'B8.linexp',niv:12,dom:'B',sub:'tabellen',naam:'Lineair tegen exponentieel',rm:true,verwar:['B6.exptabel'],
  uitleg:'Een lineaire groei krijgt elke stap hetzelfde erbij. Een exponentiële groei begint vaak langzaam, maar haalt de lineaire altijd in. Zoek met een tabel de eerste stap waarbij exponentieel groter is.',
  gen(r){ let A,a,B,g,n; do{ A=r.pick([100,200,500]); a=r.pick([20,25,50,100]); B=r.pick([50,100,200]); g=r.pick([1.2,1.25,1.5,2]); n=0; while(B*g**n<=A+a*n&&n<60) n++ }while(n<3||n>15); return {A,a,B,g,n,c:r.pick(['volgers','abonnees','leden'])} },
  vraag:v=>`Kanaal A heeft ${v.A} ${v.c} en krijgt er elke week ${v.a} bij. Kanaal B heeft ${v.B} ${v.c} en groeit elke week met factor ${nl(v.g)}. Na hoeveel weken heeft B voor het eerst meer ${v.c} dan A?`,
  antw:v=>v.n, eenheid:'weken',
  stappen:v=>[st(`A: ${v.A} + ${v.a} × w; B: ${v.B} × ${nl(v.g)}^w`),st(`Week ${v.n-1}: A = ${v.A+v.a*(v.n-1)}, B ≈ ${nl(rondaf(v.B*v.g**(v.n-1),1))} (A nog groter)`,rondaf(v.B*v.g**(v.n-1),1)),st(`Week ${v.n}: A = ${v.A+v.a*v.n}, B ≈ ${nl(rondaf(v.B*v.g**v.n,1))}`,rondaf(v.B*v.g**v.n,1)),st(`Dus na ${v.n} weken`,v.n)],
  fouten:v=>[[v.n-1,'In week '+(v.n-1)+' heeft A nog meer. Controleer met een tabel.'],[v.n+1,'In week '+v.n+' heeft B al meer.'],[Math.max(1,Math.round((v.A-v.B)/(v.B*(v.g-1)-v.a))||v.n+2),'Je rekende alsof B elke week evenveel groeit. Maar B groeit steeds harder.']],
  anders:v=>({tekst:'Maak een tabel per week.',tabel:{kop:['week','A','B'],rijen:Array.from({length:Math.min(v.n+1,8)},(_,i)=>{ const w=i<7?i:v.n; return [w,v.A+v.a*w,nl(rondaf(v.B*v.g**w,1))] })}})
});
L({id:'B8.klassen',niv:12,dom:'B',sub:'statistiek',naam:'Gemiddelde uit een tabel met klassen',rm:true,dec:1,verwar:['B4.frequentie','B5.gewogen'],
  uitleg:'Bij een tabel met klassen ken je de precieze waarden niet. Neem het klassenmidden als schatting, vermenigvuldig met de frequentie, tel op en deel door het totaal aantal.',
  gen(r){ const w=r.pick([5,10,20]),s=r.pick([0,10,20]); let f,tot,som; do{ f=[r.int(2,9),r.int(5,15),r.int(5,15),r.int(2,9)]; tot=f.reduce((a,b)=>a+b,0); som=f.reduce((a,x,i)=>a+x*(s+w*i+w/2),0) }while(Math.abs(som/tot*10-Math.round(som/tot*10))>1e-9&&false); return {w,s,f,tot,som,c:r.pick(['minuten reistijd naar school','minuten per dag op social media','minuten huiswerk per dag'])} },
  vraag:v=>`Een enquête onder ${v.tot} leerlingen over ${v.c}:<div class="vtabel">${vtabelHtml(['Klasse','Aantal'],v.f.map((x,i)=>[`${v.s+v.w*i} – < ${v.s+v.w*(i+1)}`,x]))}</div>Schat het gemiddelde met de klassenmiddens. Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.som/v.tot,1), eenheid:'minuten',
  stappen:v=>[st(`Klassenmiddens: ${v.f.map((_,i)=>nl(v.s+v.w*i+v.w/2)).join(', ')}`),st(`Midden × aantal: ${v.f.map((x,i)=>`${nl(v.s+v.w*i+v.w/2)}×${x}`).join(' + ')} = ${nl(v.som)}`,v.som),st(`${nl(v.som)} : ${v.tot} ≈ ${nl(rondaf(v.som/v.tot,1))}`,rondaf(v.som/v.tot,1))],
  fouten:v=>[[rondaf(v.f.reduce((a,x,i)=>a+x*(v.s+v.w*i),0)/v.tot,1),'Je gebruikte de ondergrens van elke klasse. Neem het midden.'],[rondaf(v.som/4,1),'Deel door het aantal leerlingen, niet door het aantal klassen.'],[rondaf(v.s+2*v.w,1),'Dat is het midden van de hele tabel. De klassen hebben niet evenveel leerlingen.']],
  anders:v=>`Doe alsof iedereen in een klasse precies in het midden zit. Dan heb je ${v.f[0]} leerlingen met ${nl(v.s+v.w/2)} minuten, ${v.f[1]} met ${nl(v.s+1.5*v.w)} minuten, enzovoort. Neem daarvan het gemiddelde.`
});
L({id:'B8.formulekiezen',niv:12,dom:'B',sub:'formules',naam:'Welke formule past bij de situatie?',verwar:['B7.expformule','B6.tweepunten'],
  uitleg:'Elke stap hetzelfde erbij: lineair, N = begin + toename × t. Elke stap een vast percentage erbij of eraf: exponentieel, N = begin × groeifactorᵗ.',
  gen(r){ const b=r.pick([200,500,800,1000]),p=r.pick([3,4,5,8,10,20]),t=r.pick(['erbij','eraf','vast']); return {b,p,t,a:r.pick([15,20,25,40]),c:r.pick(['volgers','euro','leden'])} },
  vraag:v=>`Begin: ${v.b} ${v.c}. ${v.t==='erbij'?`Elk jaar komt er ${v.p}% bij.`:v.t==='eraf'?`Elk jaar gaat er ${v.p}% af.`:`Elk jaar komen er ${v.a} bij.`} Welke formule hoort hierbij (t in jaren)?`,
  opties:v=>{ const g=nl(rondaf(v.t==='eraf'?1-v.p/100:1+v.p/100,4)); return v.t==='vast'?[[`N = ${v.b} + ${v.a} × t`,true],[`N = ${v.b} × ${v.a}<sup>t</sup>`,false,'Er komt elk jaar een vast aantal bij, dat is lineair.'],[`N = ${v.a} + ${v.b} × t`,false,'Het begingetal is '+v.b+', dat staat los.'],[`N = ${v.b} × ${nl(1+v.a/100)}<sup>t</sup>`,false,'Er komt een vast aantal bij, geen percentage.']]:[[`N = ${v.b} × ${g}<sup>t</sup>`,true],[`N = ${v.b} ${v.t==='eraf'?'−':'+'} ${v.p} × t`,false,'Een percentage erbij of eraf is exponentieel: gebruik de groeifactor.'],[`N = ${v.b} × ${nl(v.p/100)}<sup>t</sup>`,false,'De groeifactor is het hele nieuwe deel: 100% '+(v.t==='eraf'?'−':'+')+' '+v.p+'%.'],[`N = ${v.b} × ${v.t==='eraf'?nl(1+v.p/100):nl(1-v.p/100)}<sup>t</sup>`,false,v.t==='eraf'?'Bij een afname is de groeifactor kleiner dan 1.':'Bij een toename is de groeifactor groter dan 1.']] },
  stappen:v=>[st(v.t==='vast'?'Elk jaar hetzelfde aantal erbij: lineair':'Elk jaar een percentage: exponentieel'),st(v.t==='vast'?`Controle t = 1: ${v.b} + ${v.a} = ${v.b+v.a}`:`Controle t = 1: ${v.b} × ${nl(rondaf(v.t==='eraf'?1-v.p/100:1+v.p/100,4))} = ${nl(rondaf(v.b*(v.t==='eraf'?1-v.p/100:1+v.p/100),2))}`,v.t==='vast'?v.b+v.a:rondaf(v.b*(v.t==='eraf'?1-v.p/100:1+v.p/100),2))],
  anders:v=>`Reken de eerste twee jaren uit en kijk welke formule dezelfde getallen geeft.`,
  koppel:(v,r)=>({vraag:'Koppel elke situatie aan de juiste formule.',paren:r.shuffle([['500, elk jaar 20 erbij','N = 500 + 20t'],['500, elk jaar 20% erbij','N = 500 × 1,2ᵗ'],['500, elk jaar 20% eraf','N = 500 × 0,8ᵗ'],['500, elk jaar 20 eraf','N = 500 − 20t'],['500, elk jaar verdubbeld','N = 500 × 2ᵗ'],['500, elk jaar gehalveerd','N = 500 × 0,5ᵗ']]).slice(0,4)})
});

// ===== Contextopgaven in rekentoetsstijl (alle niveaus) =====
// Echte rekentoetsopgaven: een bron (folder, tabel, dienstregeling) met méér informatie dan nodig,
// en een vraag die meerdere stappen combineert. Deze leerdoelen tellen mee in oefenen én rekentoets.
const bron = (titel,inhoud,sub) => `<div class="bron"><div class="bronkop">${titel}${sub?`<span>${sub}</span>`:''}</div>${inhoud}</div>`;
const bronTabel = (kop,rijen) => `<table class="brontab"><thead><tr>${kop.map(k=>`<th>${k}</th>`).join('')}</tr></thead><tbody>${rijen.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const sterren = n => '★'.repeat(n)+'☆'.repeat(5-n);
function winkel(r){ const p=r.shuffle(CTX.product.filter(x=>x[0]!=='fiets')).slice(0,3).map(x=>({n:x[0],p:r.pick(x[1]),s:r.int(3,5),lev:r.pick(['morgen in huis','2–3 werkdagen','op voorraad'])})); return p }
const winkelBron = (w,actie,gratis) => bron('🛒 Webshop SportZone',bronTabel(['Artikel','Prijs','Beoordeling','Levering'],w.map(x=>[x.n,eur(x.p),sterren(x.s),x.lev]))+`<p class="bronvoet">Verzendkosten € 4,95 · <b>gratis vanaf ${eur(gratis)}</b>${actie?` · <span class="actie">${actie}</span>`:''}</p>`);

// ---------- Webshop: N2 t/m N5 ----------
L({id:'X2.webshop',niv:6,dom:'G',sub:'bewerkingen',naam:'Toetsopgave: bestellen in een webshop',ctx:true,
  uitleg:'Lees eerst wat er gevraagd wordt en zoek dan alleen de informatie die je nodig hebt. Let op voorwaarden zoals "gratis verzending vanaf".',
  gen(r){ const w=winkel(r); return {w,g:r.pick([50,75,100])} },
  vraag:v=>`${winkelBron(v.w,'',v.g)}Je bestelt één ${v.w[0].n} en één ${v.w[1].n}. Wat betaal je in totaal, inclusief eventuele verzendkosten?`,
  antw:v=>{ const t=v.w[0].p+v.w[1].p; return rondaf(t+(t>=v.g?0:4.95),2) }, eenheid:'€',
  stappen:v=>{ const t=v.w[0].p+v.w[1].p; return [st(`Artikelen: ${v.w[0].p} + ${v.w[1].p} = ${t}`,t),st(t>=v.g?`${eur(t)} is ${eur(v.g)} of meer: gratis verzending`:`${eur(t)} is minder dan ${eur(v.g)}: + € 4,95`),st(`Totaal: ${eur(t+(t>=v.g?0:4.95),true)}`,rondaf(t+(t>=v.g?0:4.95),2))] },
  fouten:v=>{ const t=v.w[0].p+v.w[1].p; return [[t>=v.g?rondaf(t+4.95,2):t,t>=v.g?'Vanaf '+eur(v.g)+' is verzending gratis.':'Je vergat de verzendkosten.'],[rondaf(v.w[0].p+v.w[1].p+v.w[2].p+(v.w[0].p+v.w[1].p+v.w[2].p>=v.g?0:4.95),2),'Je telde ook het derde artikel mee.']] },
  anders:v=>`Streep in de folder door wat je niet nodig hebt (beoordeling, levertijd, het derde artikel). Wat overblijft: twee prijzen en de regel over verzendkosten.`
});
L({id:'X3.webshop',niv:7,dom:'V',sub:'procent',naam:'Toetsopgave: korting en verzendkosten',rm:true,ctx:true,verwar:['V3.korting'],
  uitleg:'Bereken eerst de korting, kijk dan pas of je boven de grens voor gratis verzending komt. De volgorde maakt uit.',
  gen(r){ let w,k,g; do{ w=winkel(r); k=r.pick([20,25,40,50]); g=r.pick([50,75,100]) }while((w[0].p*k)%100!==0); return {w,k,g} },
  vraag:v=>`${winkelBron(v.w,`Deze week ${v.k}% korting op ${v.w[0].n}`,v.g)}Je bestelt één ${v.w[0].n} en één ${v.w[1].n}. Wat betaal je in totaal?`,
  antw:v=>{ const t=v.w[0].p*(100-v.k)/100+v.w[1].p; return rondaf(t+(t>=v.g?0:4.95),2) }, eenheid:'€',
  stappen:v=>{ const a=v.w[0].p*(100-v.k)/100, t=a+v.w[1].p; return [st(`${v.w[0].n}: ${100-v.k}% van ${v.w[0].p} = ${nl(a)}`,rondaf(a,2)),st(`Samen: ${nl(a)} + ${v.w[1].p} = ${nl(t)}`,rondaf(t,2)),st(t>=v.g?`Vanaf ${eur(v.g)}: gratis verzending. Totaal ${eur(t,true)}`:`Onder ${eur(v.g)}: + € 4,95 = ${eur(t+4.95,true)}`,rondaf(t+(t>=v.g?0:4.95),2))] },
  fouten:v=>{ const a=v.w[0].p*(100-v.k)/100, t=a+v.w[1].p, z=v.w[0].p+v.w[1].p; return [[rondaf(t+(t>=v.g?4.95:0),2),t>=v.g?'Je komt boven '+eur(v.g)+', dus de verzending is gratis.':'Na de korting kom je onder '+eur(v.g)+'. Dan betaal je wel verzendkosten.'],[rondaf(z*(100-v.k)/100+(z*(100-v.k)/100>=v.g?0:4.95),2),'De korting geldt alleen voor het eerste product ('+v.w[0].n+'), niet voor allebei.'],[rondaf(z+(z>=v.g?0:4.95),2),'Je vergat de korting.']] },
  anders:v=>`Werk in drie stappen: (1) nieuwe prijs van de ${v.w[0].n}, (2) optellen, (3) pas dan de regel voor verzendkosten toepassen.`
});
L({id:'X4.webshop',niv:8,dom:'V',sub:'procent',naam:'Toetsopgave: actie "2e halve prijs"',rm:true,ctx:true,verwar:['V3.korting'],
  uitleg:'Bij "2e halve prijs" krijg je de korting op het goedkoopste artikel, tenzij er iets anders staat. Lees de kleine lettertjes.',
  gen(r){ let w; do{ w=winkel(r) }while(w[0].p===w[1].p); return {w,g:r.pick([75,100,150])} },
  vraag:v=>`${winkelBron(v.w,'Actie: 2e artikel halve prijs (korting op het goedkoopste artikel)',v.g)}Je koopt één ${v.w[0].n} en één ${v.w[1].n}. Hoeveel procent korting krijg je in totaal op de artikelen? Rond af op 1 decimaal.`,
  antw:v=>{ const lo=Math.min(v.w[0].p,v.w[1].p),t=v.w[0].p+v.w[1].p; return rondaf(lo/2/t*100,1) }, eenheid:'%', dec:1,
  stappen:v=>{ const lo=Math.min(v.w[0].p,v.w[1].p),t=v.w[0].p+v.w[1].p; return [st(`Zonder actie: ${v.w[0].p} + ${v.w[1].p} = ${t}`,t),st(`Korting: helft van ${lo} = ${nl(lo/2)}`,lo/2),st(`${nl(lo/2)} : ${t} × 100 ≈ ${nl(rondaf(lo/2/t*100,1))}%`,rondaf(lo/2/t*100,1))] },
  fouten:v=>{ const lo=Math.min(v.w[0].p,v.w[1].p),hi=Math.max(v.w[0].p,v.w[1].p),t=lo+hi; return [[50,'Je krijgt 50% op één artikel, niet op allebei.'],[25,'25% klopt alleen als beide artikelen even duur zijn.'],[rondaf(hi/2/t*100,1),'De korting is op het goedkoopste artikel.']].filter(x=>x[0]!==rondaf(lo/2/t*100,1)) },
  anders:v=>`Reken eerst in euro: wat had je zonder actie betaald en hoeveel euro korting krijg je? Daarna: korting : oorspronkelijk × 100.`
});
L({id:'X5.webshop',niv:9,dom:'V',sub:'pverandering',naam:'Toetsopgave: kortingscode en btw',rm:true,ctx:true,verwar:['V6.btwexcl','V5.tweekortingen'],
  uitleg:'In webshops staan prijzen inclusief btw. Een zakelijke klant (bijvoorbeeld de school) wil de prijs zonder btw weten: deel door 1,21.',
  gen(r){ const w=winkel(r); return {w,k:r.pick([10,15,20]),n:r.pick([5,10,12,15])} },
  vraag:v=>`${winkelBron(v.w,`Kortingscode SCHOOL${v.k}: ${v.k}% op je hele bestelling`,100)}De sportsectie bestelt ${v.n} keer een ${v.w[1].n} met de kortingscode. Alle prijzen zijn inclusief 21% btw. Hoeveel is de bestelling <b>zonder</b> btw? Rond af op centen.`,
  antw:v=>rondaf(v.n*v.w[1].p*(100-v.k)/100/1.21,2), eenheid:'€',
  stappen:v=>{ const t=v.n*v.w[1].p, k=t*(100-v.k)/100; return [st(`${v.n} × ${v.w[1].p} = ${t}`,t),st(`Na ${v.k}% korting: ${nl((100-v.k)/100)} × ${t} = ${nl(k)} (incl. btw, gratis verzending)`,rondaf(k,2)),st(`Zonder btw: ${nl(k)} : 1,21 ≈ ${eur(k/1.21,true)}`,rondaf(k/1.21,2))] },
  fouten:v=>{ const k=v.n*v.w[1].p*(100-v.k)/100; return [[rondaf(k*0.79,2),'21% eraf halen klopt niet: de btw is 21% van de prijs zónder btw. Deel door 1,21.'],[rondaf(k,2),'Dat is inclusief btw.'],[rondaf(v.n*v.w[1].p/1.21,2),'Je vergat de kortingscode.']] },
  anders:v=>`Maak een strook: prijs zonder btw = 100%, met btw = 121%. Je weet de 121%. Hoeveel is 1%? En 100%?`
});
// ---------- Reizen: N2 en N4 ----------
L({id:'X2.bus',niv:6,dom:'M',sub:'tijd',naam:'Toetsopgave: welke bus moet je nemen?',ctx:true,
  uitleg:'Reken terug vanaf de tijd dat je er moet zijn. Tel alle stukken op: lopen, de rit en weer lopen.',
  gen(r){ const s=r.pick([7*60+32,7*60+37,7*60+42]),q=15; const ritten=[0,1,2,3].map(i=>s+i*q); const rit=r.pick([14,18,22,25]),loop=r.pick([4,6,8]); const begin=8*60+30; const ok=ritten.filter(t=>t+rit+loop<=begin); return {ritten,rit,loop,begin,laatste:ok[ok.length-1],lijn:r.pick([5,12,73,105])} },
  vraag:v=>`${bron('🚌 Lijn '+v.lijn+' · richting Centrum',bronTabel(['Halte','Vertrek'],[['Dorpsplein',v.ritten.map(tijdStr).join(' · ')]])+`<p class="bronvoet">Reistijd Dorpsplein → halte School: ${v.rit} minuten · wifi aan boord · Ritprijs € 1,20</p>`)}Van halte School loop je nog ${v.loop} minuten naar school. De les begint om ${tijdStr(v.begin)}. Welke bus is de laatste waarmee je op tijd bent?`,
  opties:v=>v.ritten.slice().reverse().map(t=>[tijdStr(t),t===v.laatste,t>v.laatste?`Met deze bus ben je pas om ${tijdStr(t+v.rit+v.loop)} op school.`:'Die is op tijd, maar er is een latere bus die ook op tijd is.']),
  stappen:v=>[st(`Op school uiterlijk ${tijdStr(v.begin)}`),st(`Terugrekenen: ${v.rit} + ${v.loop} = ${v.rit+v.loop} minuten onderweg`,v.rit+v.loop),st(`Bus van ${tijdStr(v.laatste)}: aankomst school ${tijdStr(v.laatste+v.rit+v.loop)}`)],
  anders:v=>`Probeer elke bus: vertrektijd + ${v.rit} + ${v.loop} minuten. Welke is het laatst, maar nog vóór ${tijdStr(v.begin)}?`
});
L({id:'X4.reis',niv:8,dom:'M',sub:'tijd',naam:'Toetsopgave: reis met overstap',ctx:true,verwar:['M4.snelheid'],
  uitleg:'Bij een overstap tel je ook de wachttijd mee. Zet alle tijden onder elkaar: vertrek, aankomst, wachten, vertrek, aankomst.',
  gen(r){ const v1=r.pick([9*60+4,9*60+14,9*60+24]),r1=r.pick([23,27,31]),ov=r.pick([4,6]); const t2=[0,1,2,3].map(i=>v1+r1+r.pick([1,2])+i*15); const r2=r.pick([18,24,35]); const aank1=v1+r1; const v2=t2.find(t=>t>=aank1+ov); return {v1,r1,ov,t2,r2,v2,aank1,stad:r.pick(CTX.stad)} },
  vraag:v=>`${bron('🚆 Reisplanner',bronTabel(['Trein','Vertrek','Aankomst','Spoor'],[[`Sprinter naar ${v.stad[0]}`,tijdStr(v.v1),tijdStr(v.aank1),'3a'],[`Intercity naar ${v.stad[1]}`,v.t2.map(tijdStr).join(' · '),`${v.r2} min rijden`,'7']])+`<p class="bronvoet">Overstaptijd op het station: minimaal ${v.ov} minuten · 1e klas toeslag € 8,50</p>`)}Je neemt de sprinter van ${tijdStr(v.v1)} en stapt over op de eerste intercity die je kunt halen. Hoeveel minuten duurt je hele reis?`,
  antw:v=>v.v2+v.r2-v.v1, eenheid:'minuten',
  stappen:v=>[st(`Aankomst sprinter: ${tijdStr(v.aank1)}`),st(`Overstap ${v.ov} min: eerste intercity om ${tijdStr(v.v2)}`),st(`Aankomst: ${tijdStr(v.v2)} + ${v.r2} = ${tijdStr(v.v2+v.r2)}`),st(`Reistijd: ${tijdStr(v.v1)} → ${tijdStr(v.v2+v.r2)} = ${v.v2+v.r2-v.v1} minuten`,v.v2+v.r2-v.v1)],
  fouten:v=>[[v.r1+v.r2,'Je vergat de wachttijd bij de overstap.'],[v.r1+v.ov+v.r2,'De intercity vertrekt niet precies na je overstaptijd. Kijk in de tabel wanneer hij gaat.'],[v.t2[0]+v.r2-v.v1===v.v2+v.r2-v.v1?v.v2+15+v.r2-v.v1:v.t2[0]+v.r2-v.v1,'Die intercity haal je niet: je hebt '+v.ov+' minuten nodig om over te stappen.']],
  anders:v=>`Maak een tijdlijn: ${tijdStr(v.v1)} vertrek → ${tijdStr(v.aank1)} aankomst → + ${v.ov} min lopen → welke intercity daarna? → + ${v.r2} min.`
});
// ---------- Kamp: N2 en N3 ----------
const kampRecept=[['spaghetti',100,'g',500,1.29],['gehakt',125,'g',500,4.49],['tomatensaus',150,'ml',500,1.79],['geraspte kaas',30,'g',200,2.19]];
L({id:'X3.kamp',niv:7,dom:'V',sub:'vtabel',naam:'Toetsopgave: boodschappen voor het kamp',rm:true,ctx:true,verwar:['V4.recept'],
  uitleg:'Reken eerst uit hoeveel je in totaal nodig hebt. Je kunt alleen hele pakken kopen: rond dus naar boven af.',
  gen(r){ const i=r.int(0,3); let n; do{ n=r.int(18,64) }while((n*kampRecept[i][1])%kampRecept[i][3]===0); return {i,n} },
  vraag:v=>{ const x=kampRecept[v.i]; return `${bron('🏕️ Kampmenu dag 2: spaghetti bolognese','<p>Per persoon:</p>'+bronTabel(['Ingrediënt','Per persoon','Verpakking','Prijs'],kampRecept.map(y=>[y[0],y[1]+' '+y[2],y[3]+' '+y[2],eur(y[4],true)]))+'<p class="bronvoet">Kookploeg: 4 leerlingen · Eten om 18:00 · Afwas: tent 2</p>')}Er gaan ${v.n} leerlingen en begeleiders mee. Wat kost de ${x[0]} voor het hele kamp?` },
  antw:v=>{ const x=kampRecept[v.i]; return rondaf(Math.ceil(v.n*x[1]/x[3])*x[4],2) }, eenheid:'€',
  stappen:v=>{ const x=kampRecept[v.i],tot=v.n*x[1],p=Math.ceil(tot/x[3]); return [st(`Nodig: ${v.n} × ${x[1]} = ${tot} ${x[2]}`,tot),st(`Pakken: ${tot} : ${x[3]} = ${nl(rondaf(tot/x[3],2))}, dus ${p} pakken (naar boven)`,p),st(`Kosten: ${p} × ${nl(x[4])} = ${eur(p*x[4],true)}`,rondaf(p*x[4],2))] },
  fouten:v=>{ const x=kampRecept[v.i],tot=v.n*x[1]; return [[rondaf(Math.floor(tot/x[3])*x[4],2),'Je rondde naar beneden af. Dan heb je te weinig: koop een pak extra.'],[rondaf(tot/x[3]*x[4],2),'Je kunt geen deel van een pak kopen.'],[rondaf(v.n*x[4],2),'Niet iedereen krijgt een heel pak.']] },
  anders:v=>`Maak een verhoudingstabel: 1 persoon → ${kampRecept[v.i][1]} ${kampRecept[v.i][2]}, ${v.n} personen → ? Hoeveel pakken van ${kampRecept[v.i][3]} ${kampRecept[v.i][2]} heb je dan minstens nodig?`
});
// ---------- Abonnementen: N4 en N5 ----------
const BUNDELS=[['Basic',8,2,20],['Plus',12,5,10],['Unlimited',17,99,0]];
const bundelKost=(b,u)=>b[1]+Math.max(0,u-b[2])*3;
L({id:'X4.bundel',niv:8,dom:'B',sub:'tabellen',naam:'Toetsopgave: het goedkoopste abonnement',rm:true,ctx:true,verwar:['B6.snijpunt'],
  uitleg:'Reken voor elk abonnement uit wat het jou kost bij jouw gebruik. Het goedkoopste per maand is niet altijd het abonnement met de laagste maandprijs.',
  gen(r){ return {u:r.int(3,8),j:r.ja()} },
  vraag:v=>`${bron('📱 Sim-only abonnementen',bronTabel(['Bundel','Per maand','Data','Extra data','Aansluitkosten'],BUNDELS.map(b=>[b[0],eur(b[1]),b[2]>50?'onbeperkt':b[2]+' GB','€ 3,- per GB',eur(b[3])]))+'<p class="bronvoet">Onbeperkt bellen en sms’en bij alle bundels · 5G inbegrepen · Maandelijks opzegbaar</p>')}Je gebruikt elke maand ${v.u} GB. ${v.j?'Wat kost het goedkoopste abonnement voor jou in het eerste jaar, inclusief aansluitkosten?':'Wat kost het goedkoopste abonnement voor jou per maand?'}`,
  antw:v=>Math.min(...BUNDELS.map(b=>v.j?bundelKost(b,v.u)*12+b[3]:bundelKost(b,v.u))), eenheid:'€',
  stappen:v=>[...BUNDELS.map(b=>st(`${b[0]}: ${b[1]}${b[2]<v.u?` + ${v.u-b[2]} × 3`:''} = ${bundelKost(b,v.u)} per maand${v.j?`, jaar: ${bundelKost(b,v.u)} × 12 + ${b[3]} = ${bundelKost(b,v.u)*12+b[3]}`:''}`,v.j?bundelKost(b,v.u)*12+b[3]:bundelKost(b,v.u))),st(`Goedkoopst: ${eur(Math.min(...BUNDELS.map(b=>v.j?bundelKost(b,v.u)*12+b[3]:bundelKost(b,v.u))))}`,Math.min(...BUNDELS.map(b=>v.j?bundelKost(b,v.u)*12+b[3]:bundelKost(b,v.u))))],
  fouten:v=>[[v.j?8*12+20:8,'Basic heeft de laagste maandprijs, maar met '+v.u+' GB betaal je extra data.'],...BUNDELS.map(b=>[v.j?bundelKost(b,v.u)*12:bundelKost(b,v.u)*12,v.j?'Vergeet de aansluitkosten niet.':'Dat is per jaar. De vraag is per maand.'])],
  anders:v=>({tekst:'Zet het in een tabel: maandprijs + extra data'+(v.j?', × 12 + aansluitkosten':'')+'.',tabel:{kop:['Bundel','Per maand bij '+v.u+' GB'],rijen:BUNDELS.map(b=>[b[0],'?'])}})
});
// ---------- Sport: N5 t/m N7 ----------
L({id:'X5.hardlopen',niv:9,dom:'M',sub:'tijd',naam:'Toetsopgave: snelheid uit een uitslagenlijst',rm:true,ctx:true,dec:1,verwar:['M5.kmums','V3.snelheid'],
  uitleg:'Snelheid in km/u = afstand in km : tijd in uren. Zet de tijd eerst om naar uren (minuten : 60). Pas op met seconden.',
  gen(r){ const d=r.pick([5,10,21.1]); const lopers=r.shuffle(NAMEN).slice(0,4).map(n=>({n,t:Math.round(d*r.int(42,70)/10)*1})); return {d,lopers,wie:r.int(0,3)} },
  vraag:v=>`${bron('🏃 Uitslag Stadsloop · '+nl(v.d)+' km',bronTabel(['Plaats','Naam','Tijd (min)','Leeftijd'],v.lopers.slice().sort((a,b)=>a.t-b.t).map((x,i)=>[i+1,x.n,x.t,14+((x.t+i)%5)]))+'<p class="bronvoet">Start 10:00 · Temperatuur 14 °C · Drankpost bij elke 2,5 km</p>')}Wat was de gemiddelde snelheid van ${v.lopers[v.wie].n} in km/u? Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.d/(v.lopers[v.wie].t/60),1), eenheid:'km/u',
  stappen:v=>{ const t=v.lopers[v.wie].t; return [st(`Tijd: ${t} min = ${t} : 60 ≈ ${nl(rondaf(t/60,4))} uur`,rondaf(t/60,4)),st(`${nl(v.d)} : ${nl(rondaf(t/60,4))} ≈ ${nl(rondaf(v.d/(t/60),1))} km/u`,rondaf(v.d/(t/60),1))] },
  fouten:v=>{ const t=v.lopers[v.wie].t; return [[rondaf(v.d/t,1)||rondaf(v.d/t*10,1),'Je deelde door minuten. km/u betekent: per uur.'],[rondaf(v.d/(t/100),1),'Een uur heeft 60 minuten, niet 100.'],[rondaf(t/v.d,1),'Dat zijn minuten per km. De vraag is km per uur.']] },
  anders:v=>`Verhoudingstabel: ${v.lopers[v.wie].t} minuten → ${nl(v.d)} km. 60 minuten → ? km.`
});
L({id:'X6.record',niv:10,dom:'V',sub:'pverandering',naam:'Toetsopgave: hoeveel procent sneller?',rm:true,ctx:true,dec:1,verwar:['V4.procentverandering','G8.afwijking'],
  uitleg:'Procentuele verandering = (nieuw − oud) : oud × 100%. Bij tijden: een kortere tijd is een verbetering. Werk in één eenheid (bijvoorbeeld seconden).',
  gen(r){ const ou=r.int(150,330),dv=r.int(5,25); const sp=r.pick(['800 m hardlopen','200 m vrije slag zwemmen','1000 m schaatsen','3 km fietsen (tijdrit)']); return {ou,nu:ou-dv,dv,sp} },
  vraag:v=>`${bron('⏱️ Persoonlijke records · '+v.sp,bronTabel(['Seizoen','Tijd','Wedstrijd','Plaats in uitslag'],[['vorig seizoen',`${Math.floor(v.ou/60)}:${String(v.ou%60).padStart(2,'0')}`,'Clubkampioenschap','4e'],['dit seizoen',`${Math.floor(v.nu/60)}:${String(v.nu%60).padStart(2,'0')}`,'Regiofinale','2e']])+'<p class="bronvoet">Tijden in minuten:seconden</p>')}Met hoeveel procent is de tijd verbeterd? Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.dv/v.ou*100,1), eenheid:'%',
  stappen:v=>[st(`Oud: ${v.ou} s, nieuw: ${v.nu} s`,v.ou),st(`Verschil: ${v.dv} s`,v.dv),st(`${v.dv} : ${v.ou} × 100 ≈ ${nl(rondaf(v.dv/v.ou*100,1))}%`,rondaf(v.dv/v.ou*100,1))],
  fouten:v=>[[rondaf(v.dv/v.nu*100,1),'Deel door de oude tijd, niet door de nieuwe.'],[v.dv,'Dat is het verschil in seconden, geen percentage.'],[rondaf((Math.floor(v.ou/60)+(v.ou%60)/100-Math.floor(v.nu/60)-(v.nu%60)/100)/(Math.floor(v.ou/60)+(v.ou%60)/100)*100,1),'Je rekende met '+Math.floor(v.nu/60)+':'+String(v.nu%60).padStart(2,'0')+' als '+Math.floor(v.nu/60)+','+String(v.nu%60).padStart(2,'0')+'. Een minuut heeft 60 seconden: reken alles om naar seconden.']],
  anders:v=>`Zet beide tijden om naar seconden (minuten × 60 + seconden). Hoeveel seconden is er afgegaan, en welk deel is dat van de oude tijd?`
});
// ---------- Energie: N6 t/m N8 ----------
const APPARATEN=[['gameconsole',150],['laptop',60],['koelkast',100],['tv',120],['bureaulamp (gloeilamp)',60],['elektrische kachel',1500]];
L({id:'X6.energie',niv:10,dom:'M',sub:'eenheden',naam:'Toetsopgave: energiekosten van apparaten',rm:true,ctx:true,verwar:['M8.verbruik'],
  uitleg:'Energie in kWh = vermogen in kW × tijd in uren. 1 kW = 1000 W. Kosten = kWh × prijs per kWh.',
  gen(r){ const a=r.pick(APPARATEN); return {a,u:r.pick([1.5,2,3,4,5]),p:r.pick([0.25,0.3,0.35,0.4]),d:r.pick([7,30,365])} },
  vraag:v=>`${bron('⚡ Energielabel en tarief',bronTabel(['Apparaat','Vermogen','Energieklasse'],APPARATEN.slice(0,4).concat([v.a]).filter((x,i,s)=>s.indexOf(x)===i).map(x=>[x[0],x[1]+' W',x[1]>500?'G':x[1]>100?'D':'B']))+`<p class="bronvoet">Stroomprijs: ${eur(v.p,true)} per kWh · Vastrecht € 6,50 per maand</p>`)}Een ${v.a[0]} staat ${nl(v.u)} uur per dag aan. Wat kost de stroom daarvan in ${v.d===7?'een week':v.d===30?'30 dagen':'een jaar (365 dagen)'}? Rond af op centen.`,
  antw:v=>rondaf(v.a[1]/1000*v.u*v.d*v.p,2), eenheid:'€',
  stappen:v=>[st(`${v.a[1]} W = ${nl(v.a[1]/1000)} kW`,v.a[1]/1000),st(`Per dag: ${nl(v.a[1]/1000)} × ${nl(v.u)} = ${nl(v.a[1]/1000*v.u)} kWh`,rondaf(v.a[1]/1000*v.u,4)),st(`${v.d} dagen: ${nl(rondaf(v.a[1]/1000*v.u*v.d,4))} kWh`,rondaf(v.a[1]/1000*v.u*v.d,4)),st(`× ${nl(v.p)} = ${eur(v.a[1]/1000*v.u*v.d*v.p,true)}`,rondaf(v.a[1]/1000*v.u*v.d*v.p,2))],
  fouten:v=>[[rondaf(v.a[1]*v.u*v.d*v.p,2),'Je rekende met watt in plaats van kilowatt. 1 kW = 1000 W.'],[rondaf(v.a[1]/1000*v.u*v.d*v.p+6.5*(v.d/30),2),'Het vastrecht betaal je toch al, het hoort niet bij dit apparaat.'],[rondaf(v.a[1]/1000*v.d*v.p,2),'Vergeet het aantal uur per dag niet.']],
  anders:v=>`kWh betekent: kilowatt × uur. Een apparaat van 1000 W dat 1 uur aan staat, gebruikt 1 kWh.`
});
L({id:'X8.terugverdien',niv:12,dom:'B',sub:'formules',naam:'Toetsopgave: terugverdientijd',rm:true,ctx:true,dec:1,verwar:['B8.breakeven'],
  uitleg:'Terugverdientijd = extra aanschafprijs : besparing per jaar. Reken de besparing eerst uit in euro per jaar.',
  gen(r){ const w1=r.pick([100,150,200]),w2=r.pick([20,30,40]),u=r.pick([3,4,5,6]),p=r.pick([0.3,0.35,0.4]),x=r.pick([60,80,100,120]); const b=rondaf((w1-w2)/1000*u*365*p,2); return {w1,w2,u,p,x,b,c:r.pick([['oude koelkast','zuinige koelkast'],['oude tv','nieuwe led-tv'],['oude pc','zuinige laptop']])} },
  vraag:v=>`${bron('💡 Vergelijking',bronTabel(['','Vermogen','Aanschaf','Garantie'],[[v.c[0],v.w1+' W','al in huis','verlopen'],[v.c[1],v.w2+' W',eur(v.x),'5 jaar']])+`<p class="bronvoet">Stroomprijs ${eur(v.p,true)} per kWh · Gebruik: ${v.u} uur per dag, 365 dagen per jaar</p>`)}Na hoeveel jaar heb je de aanschaf van de ${v.c[1]} terugverdiend door de lagere stroomkosten? Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.x/v.b,1), eenheid:'jaar',
  stappen:v=>[st(`Verschil: ${v.w1} − ${v.w2} = ${v.w1-v.w2} W = ${nl((v.w1-v.w2)/1000)} kW`,(v.w1-v.w2)/1000),st(`Per jaar: ${nl((v.w1-v.w2)/1000)} × ${v.u} × 365 = ${nl(rondaf((v.w1-v.w2)/1000*v.u*365,3))} kWh`,rondaf((v.w1-v.w2)/1000*v.u*365,3)),st(`Besparing: × ${nl(v.p)} = ${eur(v.b,true)} per jaar`,v.b),st(`${v.x} : ${nl(v.b)} ≈ ${nl(rondaf(v.x/v.b,1))} jaar`,rondaf(v.x/v.b,1))],
  fouten:v=>[[rondaf(v.x/(v.w2/1000*v.u*365*v.p),1),'Je rekende met het verbruik van het nieuwe apparaat. Het gaat om het verschil.'],[rondaf(v.x/(v.b/365),1),'Dat zijn dagen, geen jaren.'],[rondaf(v.b/v.x,1),'Je deelde omgekeerd: aanschafprijs : besparing per jaar.']],
  anders:v=>`Hoeveel euro bespaar je per jaar? Hoe vaak past dat bedrag in ${eur(v.x)}?`
});
// ---------- Afbetalen: N7 ----------
L({id:'X7.afbetalen',niv:11,dom:'V',sub:'procent',naam:'Toetsopgave: contant of op afbetaling?',rm:true,ctx:true,dec:1,verwar:['V4.procentverandering'],
  uitleg:'Tel bij afbetaling alles op: aanbetaling + alle termijnen. Vergelijk met de contante prijs: extra : contant × 100%.',
  gen(r){ const P=r.pick([599,699,799,899,1049]),A=r.pick([0,49,99]),n=r.pick([12,18,24]),T=r.pick([25,29,35,39,45,49]); return (A+n*T>P*1.03&&A+n*T<P*1.6)?{P,A,n,T,d:r.pick(['smartphone','laptop','e-bike','gameconsole'])}:{P:699,A:49,n:24,T:29,d:'smartphone'} },
  vraag:v=>`${bron('🏷️ '+v.d.charAt(0).toUpperCase()+v.d.slice(1)+' – deze maand in de aanbieding',`<p><b>Contant: ${eur(v.P)}</b></p><p>Of op afbetaling: ${v.A?eur(v.A)+' aanbetaling en ':''}${v.n} × ${eur(v.T)} per maand</p><p class="bronvoet">Inclusief 2 jaar garantie · Gratis bezorging · Kleur: zwart of zilver · Geld lenen kost geld</p>`)}Hoeveel procent betaal je bij afbetaling meer dan contant? Rond af op 1 decimaal.`,
  antw:v=>rondaf((v.A+v.n*v.T-v.P)/v.P*100,1), eenheid:'%',
  stappen:v=>[st(`Afbetaling totaal: ${v.A} + ${v.n} × ${v.T} = ${v.A+v.n*v.T}`,v.A+v.n*v.T),st(`Extra: ${v.A+v.n*v.T} − ${v.P} = ${v.A+v.n*v.T-v.P}`,v.A+v.n*v.T-v.P),st(`${v.A+v.n*v.T-v.P} : ${v.P} × 100 ≈ ${nl(rondaf((v.A+v.n*v.T-v.P)/v.P*100,1))}%`,rondaf((v.A+v.n*v.T-v.P)/v.P*100,1))],
  fouten:v=>[[rondaf((v.A+v.n*v.T-v.P)/(v.A+v.n*v.T)*100,1),'Deel door de contante prijs (het oude bedrag), niet door het totaal bij afbetaling.'],...(v.A?[[rondaf((v.n*v.T-v.P)/v.P*100,1),'Je vergat de aanbetaling.']]:[]),[v.A+v.n*v.T-v.P,'Dat is het extra bedrag in euro, geen percentage.']].filter(x=>x[0]>0),
  anders:v=>`Bereken eerst wat je in totaal kwijt bent bij afbetaling. Hoeveel euro is dat meer dan ${eur(v.P)}? Welk deel van ${eur(v.P)} is dat?`
});
// ---------- Grafiek met twee lijnen: N7 ----------
L({id:'X7.tweelijnen',niv:11,dom:'B',sub:'grafieken',naam:'Toetsopgave: twee grafieken vergelijken',ctx:true,verwar:['B3.tweelijnen','B6.snijpunt'],
  uitleg:'Bij twee lijnen in één grafiek: lees bij dezelfde waarde op de horizontale as beide lijnen af en vergelijk. Het snijpunt is waar ze even groot zijn.',
  gen(r){ const a1=r.pick([0,10,20]),b1=r.pick([4,5,6]),a2=r.pick([40,50,60]),b2=r.pick([1,2]); const x0=(a2-a1)/(b1-b2); return Number.isInteger(x0)&&x0<=20&&x0>0?{a1,b1,a2,b2,x0,c:r.pick([['Klimhal Boulder','Klimhal Vertical'],['Zwembad De Wiel','Sportfondsenbad']])}:{a1:0,b1:5,a2:40,b2:3,x0:20,c:['Klimhal Boulder','Klimhal Vertical']} },
  vraag:v=>`De kosten van een jaar sporten bij twee aanbieders (lijn A: ${v.c[0]}, lijn B: ${v.c[1]}). A rekent € ${v.b1} per bezoek${v.a1?` plus ${eur(v.a1)} inschrijfgeld`:''}, B rekent ${eur(v.a2)} lidmaatschap plus € ${v.b2} per bezoek. Vanaf hoeveel bezoeken is B goedkoper dan A?`,
  fig:v=>FIG.grafiek([{punten:[[0,v.a1],[30,v.a1+30*v.b1]],k:'a',label:'A'},{punten:[[0,v.a2],[30,v.a2+30*v.b2]],k:'b',label:'B'}],{xmax:30,xs:5,ymax:Math.ceil((v.a1+30*v.b1)/50)*50,ys:25,xl:'aantal bezoeken',yl:'kosten (€)'}),
  antw:v=>v.x0+1, eenheid:'bezoeken',
  stappen:v=>[st(`Even duur: ${v.a1} + ${v.b1}x = ${v.a2} + ${v.b2}x`),st(`Verschil per bezoek ${v.b1-v.b2}, verschil vast ${v.a2-v.a1}: ${v.a2-v.a1} : ${v.b1-v.b2} = ${v.x0}`,v.x0),st(`Bij ${v.x0} even duur, vanaf ${v.x0+1} is B goedkoper`,v.x0+1)],
  fouten:v=>[[v.x0,'Bij '+v.x0+' bezoeken zijn ze even duur. Pas daarna is B goedkoper.'],[v.a2-v.a1,'Deel het verschil in vaste kosten nog door het verschil per bezoek.'],[v.x0-1,'Bij minder bezoeken is A juist goedkoper.']],
  anders:v=>`Maak een tabel voor 0, 5, 10, … bezoeken met de kosten van A en B. Waar wisselen ze van plek?`
});

// ---------- Doorgroei naar 1S en 2F: contextopgaven in eenvoudige taal (10-12) ----------
// Voor leerlingen die rekenen wel kunnen, maar vastlopen op lange teksten (vmbo-2F-traject, eind groep 8 naar 1S).
// Regels (kort:true, gecontroleerd in tools/controleer.js): de informatie staat in een kaartje (bron),
// de vraag zelf is kort: hoogstens 12 woorden per zin. Eén handeling per zin, geen bijzinnen, geen overbodige info.
// Laadt na n9.js (bron, bronTabel) en vóór n98.js; model-helpers uit n98.js worden pas bij het maken van een vraag gebruikt.
const NIEUW_KORT_LDS = LDS.length;
const kaartje = (titel,regels) => bron(titel,regels.map(x=>`<p>${x}</p>`).join(''));

// ---------- Niveau 6 (1S, groep 8) ----------
L({id:'X6.prijskaart',niv:6,dom:'V',sub:'procent',naam:'Contextopgave: korting op het prijskaartje',ctx:true,kort:true,verwar:['V06.procentvan'],
  uitleg:'Reken eerst de korting uit. Haal die daarna van de prijs af.',
  gen(r){ let p,k; do{ p=r.pick([30,40,50,60,80,120]); k=r.pick([10,20,25,30,50]) }while(p*k%100!==0); return {p,k,ding:r.pick(['hoodie','sporttas','spijkerbroek','koptelefoon'])} },
  vraag:v=>`${kaartje('🏷️ Sportwinkel',[`${v.ding[0].toUpperCase()+v.ding.slice(1)}: <b>${eur(v.p)}</b>`,`Nu <b>${v.k}% korting</b>`])}Hoeveel betaal je nu voor de ${v.ding}?`,
  antw:v=>v.p*(100-v.k)/100, eenheid:'€',
  stappen:v=>[st(`${v.k}% van ${eur(v.p)} = ${eur(v.p*v.k/100)}`,v.p*v.k/100),st(`${eur(v.p)} − ${eur(v.p*v.k/100)} = ${eur(v.p*(100-v.k)/100)}`,v.p*(100-v.k)/100)],
  fouten:v=>[[v.p*v.k/100,'Dat is de korting. Haal die nog van de prijs af.'],[v.p-v.k,`Je haalde ${v.k} euro eraf. Het is ${v.k} procent.`],[v.p*(100+v.k)/100,'Korting maakt de prijs lager, niet hoger.']],
  model:v=>procentModel(v.k,v.p,'euro'),
  anders:v=>`Reken eerst 10% uit: ${eur(v.p)} : 10 = ${eur(v.p/10)}. Hoeveel keer 10% is ${v.k}%?`
});
L({id:'X6.bijbaan',niv:6,dom:'M',sub:'tijd',naam:'Contextopgave: loon voor je bijbaan',ctx:true,kort:true,
  uitleg:'Reken eerst uit hoeveel uur je werkt. Doe dat aantal uur keer het loon per uur.',
  gen(r){ const u=r.pick([6,7,8]),b=r.pick([8*60+30,9*60,9*60+30,12*60+30]),d=r.pick([3,3.5,4,4.5,5]); return {u,b,d,e:b+d*60} },
  vraag:v=>`${kaartje('🛒 Bijbaan in de supermarkt',[`Loon: <b>${eur(v.u)} per uur</b>`,`Zaterdag werk je van <b>${tijdStr(v.b)}</b> tot <b>${tijdStr(v.e)}</b>.`])}Hoeveel verdien je op zaterdag?`,
  antw:v=>v.u*v.d, eenheid:'€',
  stappen:v=>[st(`Van ${tijdStr(v.b)} tot ${tijdStr(v.e)} is ${nl(v.d)} uur`,v.d,'uur'),st(`${nl(v.d)} × ${eur(v.u)} = ${eur(v.u*v.d)}`,v.u*v.d)],
  fouten:v=>[[v.u*(Math.floor(v.e/60)-Math.floor(v.b/60)),'Je telde alleen de hele uren op de klok. Tel de minuten ook mee.'],[v.u*Math.floor(v.d),'Tel het halve uur ook mee.'],[v.u*(v.d+1),'Tel de uren nog eens. Je telde er één te veel.'],[v.u*(v.d-1),'Tel de uren nog eens. Je telde er één te weinig.'],[v.u+v.d,'Doe het aantal uren keer het loon, niet plus.']],
  anders:v=>`Tel in stappen van een uur vanaf ${tijdStr(v.b)}. Hoeveel stappen heb je nodig tot ${tijdStr(v.e)}?`
});

// ---------- Niveau 7 (1S → 2F) ----------
L({id:'X7.btw',niv:7,dom:'V',sub:'procent',naam:'Contextopgave: btw op de bon',rm:true,ctx:true,kort:true,verwar:['V1.procent'],
  uitleg:'Btw komt bovenop de prijs. Met btw betaal je 121%. Reken dus: prijs × 1,21.',
  gen(r){ return {p:r.pick([20,30,40,45,60,80,120]),w:r.pick(['Fietsenmaker','Telefoonwinkel','Laptopreparatie'])} },
  vraag:v=>`${bron('🧾 '+v.w,bronTabel(['Wat','Bedrag'],[['Reparatie zonder btw',eur(v.p)],['Btw 21%','?']]))}Hoeveel betaal je in totaal, met btw?`,
  antw:v=>rondaf(v.p*1.21,2), eenheid:'€',
  stappen:v=>[st(`21% van ${eur(v.p)} = ${eur(v.p*0.21,true)}`,rondaf(v.p*0.21,2)),st(`${eur(v.p)} + ${eur(v.p*0.21,true)} = ${eur(v.p*1.21,true)}`,rondaf(v.p*1.21,2))],
  fouten:v=>[[rondaf(v.p*0.21,2),'Dat is alleen de btw. Tel de prijs er nog bij.'],[v.p+21,'Btw is 21 procent, niet 21 euro.'],[rondaf(v.p/1.21,2),'Deze prijs is zonder btw. Er moet dus iets bij.']],
  anders:v=>`Zonder btw is 100%. Met btw is 100% + 21% = 121%. Reken ${eur(v.p)} × 1,21.`
});
L({id:'X7.voordeel',niv:7,dom:'V',sub:'vtabel',naam:'Contextopgave: welk pak is het voordeligst?',rm:true,ctx:true,kort:true,
  uitleg:'Reken per pak uit wat één stuk kost. Deel de prijs door het aantal. Het laagste bedrag is het voordeligst.',
  gen(r){ const per=r.shuffle([0.55,0.6,0.65]),n=[4,6,12]; return {n,per,ding:r.pick([['blikjes','blikje'],['pakjes drinken','pakje'],['repen','reep']])} },
  vraag:v=>`${bron('🛒 In de aanbieding',bronTabel(['Pak','Prijs'],v.n.map((n,i)=>[`${n} ${v.ding[0]}`,eur(n*v.per[i],true)])))}Welk pak is het voordeligst per ${v.ding[1]}?`,
  opties:v=>{ const lo=Math.min(...v.per); return v.n.map((n,i)=>[`${n} ${v.ding[0]}`,v.per[i]===lo,`Hier kost één ${v.ding[1]} ${eur(v.per[i],true)}. Dat is meer dan ${eur(lo,true)}.`]) },
  stappen:v=>v.n.map((n,i)=>st(`${eur(n*v.per[i],true)} : ${n} = ${eur(v.per[i],true)} per ${v.ding[1]}`,v.per[i],'€')),
  anders:v=>`Een groot pak is niet altijd voordeliger. Deel bij elk pak de prijs door het aantal ${v.ding[0]}.`
});
L({id:'X7.terras',niv:7,dom:'M',sub:'oppervlak',naam:'Contextopgave: tegels voor het terras',ctx:true,kort:true,verwar:['M1.rechthoek'],
  uitleg:'Reken uit hoeveel tegels er in de lengte passen en hoeveel in de breedte. Doe die twee keer elkaar.',
  gen(r){ return {l:r.pick([3,4,5,6]),b:r.pick([2,3,4]),t:r.pick([[50,2],[25,4]])} },
  vraag:v=>`${kaartje('🧱 Bouwmarkt',[`Terrastegel: <b>${v.t[0]} cm × ${v.t[0]} cm</b>`,`Je terras is <b>${v.l} m</b> lang en <b>${v.b} m</b> breed.`])}Hoeveel tegels heb je nodig?`,
  antw:v=>v.l*v.t[1]*v.b*v.t[1], eenheid:'tegels',
  stappen:v=>[st(`In ${v.l} m passen ${v.l} × ${v.t[1]} = ${v.l*v.t[1]} tegels`,v.l*v.t[1],'tegels'),st(`In ${v.b} m passen ${v.b} × ${v.t[1]} = ${v.b*v.t[1]} tegels`,v.b*v.t[1],'tegels'),st(`${v.l*v.t[1]} × ${v.b*v.t[1]} = ${v.l*v.t[1]*v.b*v.t[1]}`,v.l*v.t[1]*v.b*v.t[1])],
  fouten:v=>[[v.l*v.b,'Dat is het aantal vierkante meters. Er past meer dan één tegel in 1 m².'],[v.l*v.b*v.t[1],`Langs 1 meter passen ${v.t[1]} tegels. Dat geldt voor de lengte én de breedte.`],[2*(v.l+v.b)*v.t[1],'Dat zijn de tegels langs de rand. Het hele terras moet vol.']],
  anders:v=>`Teken 1 m² als vierkant. Hoeveel tegels van ${v.t[0]} cm passen erin? Doe dat keer ${v.l*v.b} m².`
});
L({id:'X7.wandelkaart',niv:7,dom:'V',sub:'schaal',naam:'Contextopgave: afstand op de wandelkaart',rm:true,ctx:true,kort:true,verwar:['V04.schaal'],
  uitleg:'Bij schaal 1 : 25 000 is 1 cm op de kaart 25 000 cm echt. Dat is 250 meter.',
  gen(r){ return {c:r.pick([4,6,8,10,12,14,18])} },
  vraag:v=>`${kaartje('🗺️ Wandelkaart',['Schaal <b>1 : 25 000</b>',`De route is op de kaart <b>${v.c} cm</b> lang.`])}Hoeveel kilometer is de route echt?`,
  antw:v=>v.c*0.25, eenheid:'km',
  stappen:v=>[st('1 cm op de kaart = 25 000 cm = 250 m',250,'m'),st(`${v.c} × 250 m = ${v.c*250} m`,v.c*250,'m'),st(`${v.c*250} m = ${nl(v.c*0.25)} km`,v.c*0.25)],
  fouten:v=>[[v.c*25000,'Dat is in centimeter. Reken om naar kilometer.'],[v.c*250,'Dat is in meter. 1 km = 1000 m.'],[v.c*2.5,'Let op de nullen. 1 cm is 250 m. Dat is 0,25 km.']],
  anders:v=>`Maak een tabel. Kaart 1 cm → echt 250 m. Kaart ${v.c} cm → echt ? m. Reken daarna om naar km.`
});
L({id:'X7.glazen',niv:7,dom:'M',sub:'inhoud',naam:'Contextopgave: glazen vullen',ctx:true,kort:true,verwar:['M4.inhoudmaten'],
  uitleg:'Reken de liters eerst om naar milliliter. 1 liter = 1000 ml. Deel daarna door de inhoud van één glas.',
  gen(r){ const [L_,g]=r.pick([[1,200],[1,250],[1.5,250],[1.5,300],[2,200],[2,250]]); return {L:L_,g,n:r.pick([1,2,3])} },
  vraag:v=>`${kaartje('🥤 Verjaardag',[`Je hebt <b>${v.n} ${v.n===1?'fles':'flessen'}</b> limonade van <b>${nl(v.L)} liter</b>.`,`Een glas is <b>${v.g} ml</b>.`])}Hoeveel glazen kun je vullen?`,
  antw:v=>v.n*v.L*1000/v.g, eenheid:'glazen',
  stappen:v=>[st(`${v.n} × ${nl(v.L)} liter = ${nl(v.n*v.L)} liter = ${v.n*v.L*1000} ml`,v.n*v.L*1000,'ml'),st(`${v.n*v.L*1000} : ${v.g} = ${v.n*v.L*1000/v.g}`,v.n*v.L*1000/v.g)],
  fouten:v=>[[v.L*1000/v.g,`Dat is voor één fles. Je hebt er ${v.n}.`],[rondaf(v.n*v.L*100/v.g,2),'1 liter is 1000 ml, niet 100 ml.'],[rondaf(v.n*v.L*10000/v.g,0),'1 liter is 1000 ml, niet 10 000 ml.']],
  anders:v=>`Hoeveel glazen van ${v.g} ml gaan er in 1 liter (1000 ml)? Doe dat keer ${nl(v.n*v.L)}.`
});
L({id:'X7.fietshuur',niv:7,dom:'B',sub:'formules',naam:'Contextopgave: fiets huren',ctx:true,kort:true,verwar:['B2.woordformule'],
  uitleg:'Het vaste bedrag betaal je één keer. Het bedrag per uur doe je keer het aantal uren. Tel die twee op.',
  gen(r){ return {vast:r.pick([3,4,5,6]),u:r.pick([2,2.5,3]),h:r.pick([2,3,4,5,6])} },
  vraag:v=>`${kaartje('🚲 Fietsverhuur',[`Prijs = <b>${eur(v.vast)}</b> + <b>${eur(v.u,v.u%1!==0)} per uur</b>`])}Je huurt een fiets voor ${v.h} uur. Wat betaal je?`,
  antw:v=>v.vast+v.u*v.h, eenheid:'€',
  stappen:v=>[st(`Per uur: ${v.h} × ${eur(v.u,v.u%1!==0)} = ${eur(v.u*v.h)}`,v.u*v.h),st(`Plus het vaste bedrag: ${eur(v.u*v.h)} + ${eur(v.vast)} = ${eur(v.vast+v.u*v.h)}`,v.vast+v.u*v.h)],
  fouten:v=>[[(v.vast+v.u)*v.h,`De ${eur(v.vast)} betaal je maar één keer.`],[v.u*v.h,`Vergeet het vaste bedrag van ${eur(v.vast)} niet.`],[v.vast*v.h+v.u,'Je hebt de bedragen omgedraaid. Alleen het bedrag per uur gaat keer de uren.']],
  anders:v=>`Maak een tabel: 1 uur, 2 uur, 3 uur … Begin bij ${eur(v.vast)} en tel steeds ${eur(v.u,v.u%1!==0)} erbij.`
});

// ---------- Niveau 8 (2F, vmbo-eindniveau) ----------
L({id:'X8.score',niv:8,dom:'V',sub:'procent',naam:'Contextopgave: hoeveel procent goed?',rm:true,ctx:true,kort:true,dec:1,verwar:['V2.procent'],
  uitleg:'Deel het aantal goed door het totaal. Doe daarna keer 100.',
  gen(r){ const t=r.pick([20,25,40,50,80]); return {t,g:r.int(Math.ceil(t*0.5),t-1),vak:r.pick(['wiskunde','aardrijkskunde','biologie','Engels'])} },
  vraag:v=>`${bron('📝 Uitslag toets '+v.vak,bronTabel(['Vragen','Goed'],[[v.t,v.g]]))}Hoeveel procent van de vragen had je goed?`,
  antw:v=>rondaf(v.g/v.t*100,1), eenheid:'%',
  stappen:v=>[st(`${v.g} : ${v.t} = ${nl(rondaf(v.g/v.t,4))}`,rondaf(v.g/v.t,4),''),st(`${nl(rondaf(v.g/v.t,4))} × 100 = ${nl(rondaf(v.g/v.t*100,1))}%`,rondaf(v.g/v.t*100,1))],
  fouten:v=>[[rondaf((v.t-v.g)/v.t*100,1),'Dat is het percentage fout.'],[v.g,'Dat is het aantal goed, nog geen procent.'],[rondaf(v.t/v.g*100,1),'Andersom: deel het aantal goed door het totaal.']],
  anders:v=>`Maak een tabel. ${v.t} vragen = 100%. Hoeveel procent is 1 vraag? En ${v.g} vragen?`
});
L({id:'X8.verbruik',niv:8,dom:'V',sub:'vtabel',naam:'Contextopgave: hoe zuinig is de scooter?',rm:true,ctx:true,kort:true,verwar:['V2.vtabel'],
  uitleg:'Je zoekt het aantal kilometer op 1 liter. Deel de kilometers door de liters.',
  gen(r){ return {k:r.pick([30,35,40,45,50]),l:r.pick([3,4,4.5,5,6])} },
  vraag:v=>`${kaartje('🛵 Scooter',[`Gereden: <b>${nl(v.k*v.l)} km</b>`,`Getankt: <b>${nl(v.l)} liter</b> benzine`])}Hoeveel kilometer rijdt de scooter op 1 liter?`,
  antw:v=>v.k, eenheid:'km',
  stappen:v=>[st(`${nl(v.k*v.l)} km : ${nl(v.l)} liter = ${v.k} km per liter`,v.k)],
  fouten:v=>[[rondaf(v.l/(v.k*v.l),3),'Andersom: deel de kilometers door de liters.'],[rondaf(v.k*v.l*v.l,1),'Je moet delen, niet keer doen.'],[rondaf(v.k*v.l-v.l,1),'Min doen helpt hier niet. Deel de kilometers door de liters.']],
  anders:v=>`Maak een tabel. ${nl(v.l)} liter → ${nl(v.k*v.l)} km. 1 liter → ? km. Wat doe je om van ${nl(v.l)} naar 1 te gaan?`
});
L({id:'X8.rit',niv:8,dom:'V',sub:'schaal',naam:'Contextopgave: hoe lang duurt de rit?',rm:true,ctx:true,kort:true,verwar:['M4.snelheid'],
  uitleg:'Deel de afstand door de snelheid. Dan weet je de tijd in uren. Doe keer 60 voor minuten.',
  gen(r){ let s,m; do{ s=r.pick([40,60,80,90,120]); m=r.pick([15,20,30,40,45,50,75,90]) }while((s*m)%60!==0||s*m/60<10); return {s,m,a:s*m/60,w:r.pick(['bus','trein','auto'])} },
  vraag:v=>`${kaartje(v.w==='trein'?'🚆 Treinreis':v.w==='bus'?'🚌 Busreis':'🚗 Autorit',[`Afstand: <b>${v.a} km</b>`,`Gemiddelde snelheid: <b>${v.s} km per uur</b>`])}Hoeveel minuten duurt de rit?`,
  antw:v=>v.m, eenheid:'minuten',
  stappen:v=>[st(`${v.a} : ${v.s} = ${nl(rondaf(v.a/v.s,4))} uur`,rondaf(v.a/v.s,4),'uur'),st(`${nl(rondaf(v.a/v.s,4))} × 60 = ${v.m} minuten`,v.m)],
  fouten:v=>[[rondaf(v.a/v.s,2),'Dat is in uren. Doe keer 60 voor minuten.'],[rondaf(v.a/v.s*100,0),'Een uur heeft 60 minuten, niet 100.'],[rondaf(v.s/v.a*60,1),'Deel de afstand door de snelheid, niet andersom.']].filter(x=>x[0]!==v.m),
  anders:v=>`Hoeveel km rijd je in 1 minuut? ${v.s} : 60 = ${nl(rondaf(v.s/60,2))} km. Hoeveel minuten heb je nodig voor ${v.a} km?`
});
L({id:'X8.bekers',niv:8,dom:'G',sub:'bewerkingen',naam:'Contextopgave: hoeveel dozen kopen?',rm:true,ctx:true,kort:true,
  uitleg:'Deel wat je nodig hebt door wat er in één doos zit. Je kunt alleen hele dozen kopen. Rond dus naar boven af.',
  gen(r){ let n,d; do{ n=r.int(120,480); d=r.pick([24,36,48,50]) }while(n%d===0||n%d<d/4); return {n,d,ding:r.pick(['bekers','bordjes','servetten'])} },
  vraag:v=>`${kaartje('🎉 Schoolfeest',[`Nodig: <b>${v.n} ${v.ding}</b>`,`In één doos zitten <b>${v.d} ${v.ding}</b>.`])}Hoeveel dozen moet je kopen?`,
  antw:v=>Math.ceil(v.n/v.d), eenheid:'dozen',
  stappen:v=>[st(`${v.n} : ${v.d} = ${nl(rondaf(v.n/v.d,2))}`,rondaf(v.n/v.d,2),''),st(`Je kunt geen deel van een doos kopen: ${Math.ceil(v.n/v.d)} dozen`,Math.ceil(v.n/v.d))],
  fouten:v=>[[Math.floor(v.n/v.d),`Dan heb je te weinig ${v.ding}. Rond naar boven af.`],[rondaf(v.n/v.d,1),'Je kunt geen deel van een doos kopen.'],[v.n*v.d,'Je moet delen, niet keer doen.']],
  anders:v=>`Tel in stappen van ${v.d}: ${v.d}, ${2*v.d}, ${3*v.d} … Wanneer kom je boven ${v.n}?`
});
L({id:'X8.recept',niv:8,dom:'V',sub:'vtabel',naam:'Contextopgave: recept voor meer personen',rm:true,ctx:true,kort:true,verwar:['V03.recept'],
  uitleg:'Reken eerst uit wat 1 persoon nodig heeft. Doe dat daarna keer het nieuwe aantal personen.',
  gen(r){ let p,t,a; do{ p=r.pick([4,6]); t=r.pick([3,9,10,14,15]); a=r.pick([150,200,250,300,400,500]) }while(t===p||(a*t)%p!==0); return {p,t,a,ing:r.pick(['pasta','rijst','gehakt','kaas'])} },
  vraag:v=>`${kaartje('🍝 Recept voor '+v.p+' personen',[`<b>${v.a} gram</b> ${v.ing}`])}Je kookt voor ${v.t} personen. Hoeveel gram ${v.ing} heb je nodig?`,
  antw:v=>v.a*v.t/v.p, eenheid:'gram',
  stappen:v=>[st(`1 persoon: ${v.a} : ${v.p} = ${nl(rondaf(v.a/v.p,2))} gram`,rondaf(v.a/v.p,2),'gram'),st(`${v.t} personen: ${v.t} × ${nl(rondaf(v.a/v.p,2))} = ${nl(v.a*v.t/v.p)} gram`,v.a*v.t/v.p)],
  fouten:v=>[[v.a+(v.t-v.p),`Je telde ${Math.abs(v.t-v.p)} gram bij of eraf. Reken met de verhouding.`],[v.a*v.t,`Je deed keer ${v.t}. Reken eerst uit wat 1 persoon nodig heeft.`],[rondaf(v.a*v.p/v.t,1),'Andersom: meer personen betekent meer gram.']].filter(x=>x[0]!==v.a*v.t/v.p),
  anders:v=>`Maak een tabel. ${v.p} personen → ${v.a} gram. 1 persoon → ? gram. ${v.t} personen → ? gram.`
});
L({id:'X8.aquarium',niv:8,dom:'M',sub:'inhoud',naam:'Contextopgave: water in het aquarium',rm:true,ctx:true,kort:true,dec:2,verwar:['M2.inhoud'],
  uitleg:'Het water komt niet tot de rand. Haal dat stuk eerst van de hoogte af. Inhoud = lengte × breedte × hoogte. 1 liter = 1000 cm³.',
  gen(r){ return {l:r.pick([40,50,60,80,100]),b:r.pick([25,30,40]),h:r.pick([30,40,50]),x:r.pick([4,5,8,10])} },
  vraag:v=>`${kaartje('🐠 Aquarium',[`Lengte <b>${v.l} cm</b>, breedte <b>${v.b} cm</b>, hoogte <b>${v.h} cm</b>`])}Het water staat ${v.x} cm onder de rand. Hoeveel liter water zit erin?`,
  antw:v=>v.l*v.b*(v.h-v.x)/1000, eenheid:'liter',
  stappen:v=>[st(`Hoogte van het water: ${v.h} − ${v.x} = ${v.h-v.x} cm`,v.h-v.x,'cm'),st(`${v.l} × ${v.b} × ${v.h-v.x} = ${nl(v.l*v.b*(v.h-v.x))} cm³`,v.l*v.b*(v.h-v.x),'cm³'),st(`${nl(v.l*v.b*(v.h-v.x))} : 1000 = ${nl(v.l*v.b*(v.h-v.x)/1000)} liter`,v.l*v.b*(v.h-v.x)/1000)],
  fouten:v=>[[v.l*v.b*v.h/1000,`Het water komt niet tot de rand. Haal ${v.x} cm van de hoogte af.`],[v.l*v.b*(v.h-v.x),'Dat is in cm³. 1 liter = 1000 cm³.'],[v.l*v.b*(v.h-v.x)/100,'1 liter is 1000 cm³, niet 100 cm³.']],
  anders:v=>`Reken in dm: ${nl(v.l/10)} dm × ${nl(v.b/10)} dm × ${nl((v.h-v.x)/10)} dm. 1 dm³ = 1 liter.`
});

// ---------- Uitbreiding 10-12 avond: Verbanden en Meten (voorstel 4 van de verbeterslag) ----------
L({id:'X7.temperatuur',niv:7,dom:'G',sub:'negatief',naam:'Contextopgave: verschil in temperatuur',ctx:true,kort:true,verwar:['M3.temperatuur'],
  uitleg:'Tel eerst van de temperatuur onder nul tot 0. Tel daarna van 0 tot de temperatuur boven nul. Tel die twee op.',
  gen(r){ return {k:r.int(2,9),w:r.int(3,14),plaats:r.pick(['Groningen','Maastricht','Alkmaar','Zwolle'])} },
  vraag:v=>`${kaartje('🌡️ Weerbericht '+v.plaats,[`Vannacht: <b>−${v.k} °C</b>`,`Vanmiddag: <b>${v.w} °C</b>`])}Hoeveel graden wordt het warmer?`,
  antw:v=>v.k+v.w, eenheid:'graden',
  stappen:v=>[st(`Van −${v.k} naar 0 is ${v.k} graden`,v.k,'graden'),st(`Van 0 naar ${v.w} is ${v.w} graden`,v.w,'graden'),st(`${v.k} + ${v.w} = ${v.k+v.w}`,v.k+v.w)],
  fouten:v=>[[Math.abs(v.w-v.k),'Je deed min. Onder nul tel je de graden tot 0 erbij.'],[v.w,'Je vergat de graden onder nul.'],[v.k,'Je vergat de graden boven nul.']],
  anders:v=>`Teken een thermometer. Tel van −${v.k} omhoog naar 0, en dan door naar ${v.w}.`
});
L({id:'X7.dienstregeling',niv:7,dom:'M',sub:'tijd',naam:'Contextopgave: hoe lang duurt de busrit?',ctx:true,kort:true,verwar:['X2.bus'],
  uitleg:'Tel eerst door tot het volgende hele uur. Tel daarna de minuten na het hele uur erbij.',
  gen(r){ const v=r.int(7,17)*60+r.pick([12,25,38,47,53]); const d=r.int(22,58); return {v,d,a:v+d,lijn:r.pick([3,14,55,170])} },
  vraag:v=>`${bron('🚌 Lijn '+v.lijn,bronTabel(['Halte','Tijd'],[['Station',tijdStr(v.v)],['Ziekenhuis',tijdStr(v.a)]]))}Hoeveel minuten duurt de rit van Station naar Ziekenhuis?`,
  antw:v=>v.d, eenheid:'minuten',
  stappen:v=>{ const h=Math.ceil((v.v+1)/60)*60; return h>=v.a?[st(`${tijdStr(v.v)} → ${tijdStr(v.a)} = ${v.d} minuten`,v.d)]:[st(`${tijdStr(v.v)} → ${tijdStr(h)} = ${h-v.v} minuten`,h-v.v,'minuten'),st(`${tijdStr(h)} → ${tijdStr(v.a)} = ${v.a-h} minuten`,v.a-h,'minuten'),st(`${h-v.v} + ${v.a-h} = ${v.d}`,v.d)] },
  fouten:v=>[[(Math.floor(v.a/60)*100+v.a%60)-(Math.floor(v.v/60)*100+v.v%60),'Je rekende alsof een uur 100 minuten heeft. Een uur heeft 60 minuten.'],[v.d+60,'Je telde een uur te veel.'],[Math.abs(v.a%60-v.v%60),'Je keek alleen naar de minuten. Kijk ook naar het uur.']],
  anders:v=>`Tel in stappen: van ${tijdStr(v.v)} naar het hele uur, en dan verder naar ${tijdStr(v.a)}.`
});
L({id:'X7.schatten',niv:7,dom:'G',sub:'bewerkingen',naam:'Contextopgave: boodschappen schatten',ctx:true,kort:true,
  uitleg:'Bij schatten rond je elke prijs af op hele euro’s. Tel daarna de afgeronde bedragen op.',
  gen(r){ const p=Array.from({length:4},()=>r.int(1,6)+r.pick([0.05,0.1,0.9,0.95,0.98,0.15])); return {p:p.map(x=>rondaf(x,2)),n:r.pick(['chips','drinken','fruit','koekjes'])} },
  vraag:v=>`${bron('🧺 Boodschappen voor de klassenavond',bronTabel(['Wat','Prijs'],[['chips',eur(v.p[0],true)],['drinken',eur(v.p[1],true)],['fruit',eur(v.p[2],true)],['koekjes',eur(v.p[3],true)]]))}Rond elke prijs af op hele euro’s. Hoeveel is het samen ongeveer?`,
  antw:v=>v.p.reduce((s,x)=>s+Math.round(x),0), eenheid:'€',
  stappen:v=>[st(`Afgerond: ${v.p.map(x=>Math.round(x)).join(' + ')}`),st(`${v.p.map(x=>Math.round(x)).join(' + ')} = ${v.p.reduce((s,x)=>s+Math.round(x),0)}`,v.p.reduce((s,x)=>s+Math.round(x),0))],
  fouten:v=>[[v.p.reduce((s,x)=>s+Math.floor(x),0),'Je liet de centen weg. Bij € 3,95 rond je af naar € 4.'],[rondaf(v.p.reduce((s,x)=>s+x,0),2),'Dat is precies uitgerekend. De vraag is: rond eerst af en tel dan op.'],[v.p.reduce((s,x)=>s+Math.ceil(x),0),'Je rondde alles naar boven af. Bij € 2,10 rond je af naar € 2.']],
  anders:v=>`Is ${eur(v.p[0],true)} dichter bij ${Math.floor(v.p[0])} of bij ${Math.ceil(v.p[0])} euro? Doe dat bij elke prijs.`
});
const AFSTAND=[['Alkmaar','Heiloo',6],['Alkmaar','Castricum',11],['Alkmaar','Bergen',6],['Heiloo','Castricum',6],['Heiloo','Bergen',9],['Castricum','Bergen',14]];
L({id:'X7.afstanden',niv:7,dom:'B',sub:'tabellen',naam:'Contextopgave: afstanden in een tabel',ctx:true,kort:true,
  uitleg:'Zoek de ene plaats links in de tabel. Zoek de andere plaats bovenaan. Waar rij en kolom elkaar raken, staat de afstand.',
  gen(r){ const p=r.shuffle(['Alkmaar','Heiloo','Castricum','Bergen']); return {a:p[0],b:p[1],c:p[2],t:r.pick([2,4,5])} },
  vraag:v=>{ const pl=['Alkmaar','Heiloo','Castricum','Bergen']; return `${bron('🚲 Fietsafstanden in km',bronTabel(['',...pl],pl.map(x=>[x,...pl.map(y=>x===y?'–':afst(x,y))])))}Je fietst ${v.t} keer per week van ${v.a} naar ${v.b} en terug. Hoeveel km is dat per week?` },
  antw:v=>afst(v.a,v.b)*2*v.t, eenheid:'km',
  stappen:v=>[st(`${v.a} – ${v.b}: ${afst(v.a,v.b)} km`,afst(v.a,v.b),'km'),st(`Heen en terug: 2 × ${afst(v.a,v.b)} = ${2*afst(v.a,v.b)} km`,2*afst(v.a,v.b),'km'),st(`${v.t} keer: ${v.t} × ${2*afst(v.a,v.b)} = ${2*afst(v.a,v.b)*v.t}`,2*afst(v.a,v.b)*v.t)],
  fouten:v=>[[afst(v.a,v.b)*v.t,'Je vergat de terugweg.'],[afst(v.a,v.b)*2,`Dat is één keer heen en terug. Je fietst ${v.t} keer.`],[afst(v.a,v.c)*2*v.t,'Kijk goed in welke rij en kolom je zoekt.']],
  anders:v=>`Zoek eerst de afstand ${v.a} – ${v.b}. Hoeveel km is heen en terug? Doe dat keer ${v.t}.`
});
function afst(x,y){ const r=AFSTAND.find(a=>(a[0]===x&&a[1]===y)||(a[0]===y&&a[1]===x)); return r?r[2]:0 }
L({id:'X7.hek',niv:7,dom:'M',sub:'oppervlak',naam:'Contextopgave: een hek om de tuin',ctx:true,kort:true,verwar:['M1.rechthoek'],
  uitleg:'Een hek gaat om de rand. Je rekent dus de omtrek uit: alle zijden bij elkaar. Haal de opening voor het poortje eraf.',
  gen(r){ return {l:r.int(6,15),b:r.int(4,9),p:r.pick([1,2])} },
  vraag:v=>`${kaartje('🌳 Tuin',[`Lengte <b>${v.l} m</b>, breedte <b>${v.b} m</b>`,`Het poortje is <b>${v.p} m</b> breed.`])}Er komt een hek om de tuin, behalve bij het poortje. Hoeveel meter hek is nodig?`,
  antw:v=>2*(v.l+v.b)-v.p, eenheid:'m',
  stappen:v=>[st(`Omtrek: ${v.l} + ${v.b} + ${v.l} + ${v.b} = ${2*(v.l+v.b)} m`,2*(v.l+v.b),'m'),st(`Zonder poortje: ${2*(v.l+v.b)} − ${v.p} = ${2*(v.l+v.b)-v.p}`,2*(v.l+v.b)-v.p)],
  fouten:v=>[[v.l*v.b,'Dat is de oppervlakte. Een hek gaat om de rand.'],[2*(v.l+v.b),'Je vergat het poortje eraf te halen.'],[v.l+v.b-v.p,'Een tuin heeft vier zijden, niet twee.']],
  anders:v=>`Loop in gedachten om de tuin: ${v.l} m, ${v.b} m, ${v.l} m, ${v.b} m. Haal dan ${v.p} m af.`
});
L({id:'X8.stroom',niv:8,dom:'M',sub:'eenheden',naam:'Contextopgave: stroom van een apparaat',rm:true,ctx:true,kort:true,dec:2,
  uitleg:'Kilowattuur (kWh) = kilowatt × uren. 1000 watt = 1 kilowatt.',
  gen(r){ const [n,w,u]=r.pick([['lamp',10,[3,5,8]],['laptop',60,[2,3,4]],['tv',100,[2,3,4]],['spelcomputer',150,[1,2,3]]]); return {n,w,u:r.pick(u),d:r.pick([7,30])} },
  vraag:v=>`${kaartje('🔌 Energielabel',[`${v.n[0].toUpperCase()+v.n.slice(1)}: <b>${nl(v.w)} watt</b>`,`Aan: <b>${v.u} uur per dag</b>`])}Hoeveel kWh gebruikt het apparaat in ${v.d} dagen?`,
  antw:v=>rondaf(v.w/1000*v.u*v.d,2), eenheid:'kWh',
  stappen:v=>[st(`${nl(v.w)} watt = ${nl(v.w/1000)} kilowatt`,v.w/1000,'kW'),st(`Per dag: ${nl(v.w/1000)} × ${v.u} = ${nl(rondaf(v.w/1000*v.u,3))} kWh`,rondaf(v.w/1000*v.u,3),'kWh'),st(`${v.d} dagen: ${v.d} × ${nl(rondaf(v.w/1000*v.u,3))} = ${nl(rondaf(v.w/1000*v.u*v.d,2))}`,rondaf(v.w/1000*v.u*v.d,2))],
  fouten:v=>[[v.w*v.u*v.d,'Dat is in wattuur. Deel door 1000 voor kWh.'],[rondaf(v.w/1000*v.u,3),`Dat is voor één dag. Doe keer ${v.d}.`],[rondaf(v.w/100*v.u*v.d,2),'1 kilowatt is 1000 watt, niet 100.']],
  anders:v=>`Reken eerst de watt om naar kilowatt: deel door 1000. Doe dan keer de uren en keer de dagen.`
});
L({id:'X8.grafiek',niv:8,dom:'B',sub:'grafieken',naam:'Contextopgave: staafgrafiek lezen',ctx:true,kort:true,
  uitleg:'Lees bij elke staaf af hoe hoog hij komt. Gebruik de lijnen van de grafiek.',
  gen(r){ const m=['jan','feb','mrt','apr','mei','jun']; const w=m.map(()=>r.int(2,14)*10); let i,j; do{ i=r.int(0,5); j=r.int(0,5) }while(i===j||w[i]===w[j]); return {m,w,i,j} },
  vraag:v=>`${bron('📊 Bezoekers van de skatebaan per maand',FIG.staaf(v.m,v.w,{ymax:150,ys:10,yl:'bezoekers'}))}Hoeveel bezoekers waren er in ${MAAND_LANG[v.i]} meer of minder dan in ${MAAND_LANG[v.j]}? Geef het verschil.`,
  antw:v=>Math.abs(v.w[v.i]-v.w[v.j]), eenheid:'bezoekers',
  stappen:v=>[st(`${MAAND_LANG[v.i]}: ${v.w[v.i]}`,v.w[v.i],'bezoekers'),st(`${MAAND_LANG[v.j]}: ${v.w[v.j]}`,v.w[v.j],'bezoekers'),st(`Verschil: ${Math.max(v.w[v.i],v.w[v.j])} − ${Math.min(v.w[v.i],v.w[v.j])} = ${Math.abs(v.w[v.i]-v.w[v.j])}`,Math.abs(v.w[v.i]-v.w[v.j]))],
  fouten:v=>[[v.w[v.i]+v.w[v.j],'Je telde op. Het verschil vind je met min.'],[Math.abs(v.w[v.i]-v.w[v.j])/10,'Elke lijn is 10 bezoekers, niet 1.'],[v.w[v.i],'Dat is alleen de eerste maand.']],
  anders:v=>`Leg een liniaal bij de bovenkant van elke staaf. Welk getal staat ernaast?`
});
const MAAND_LANG=['januari','februari','maart','april','mei','juni'];
L({id:'X8.gemiddeld',niv:8,dom:'B',sub:'statistiek',naam:'Contextopgave: je gemiddelde cijfer',rm:true,ctx:true,kort:true,dec:1,verwar:['B2.gemiddelde'],
  uitleg:'Gemiddelde = alle cijfers bij elkaar opgeteld, gedeeld door het aantal cijfers.',
  gen(r){ const n=r.pick([3,4,5]); return {c:Array.from({length:n},()=>r.int(4,9)+r.pick([0,0.5])),vak:r.pick(['Nederlands','wiskunde','geschiedenis','Engels'])} },
  vraag:v=>`${bron('📒 Cijfers '+v.vak,bronTabel(['Toets',...v.c.map((x,i)=>i+1)],[['Cijfer',...v.c.map(x=>nl(x))]]))}Wat is je gemiddelde cijfer? Rond af op 1 decimaal.`,
  antw:v=>rondaf(v.c.reduce((s,x)=>s+x,0)/v.c.length,1), eenheid:'',
  stappen:v=>[st(`Samen: ${v.c.map(x=>nl(x)).join(' + ')} = ${nl(v.c.reduce((s,x)=>s+x,0))}`,v.c.reduce((s,x)=>s+x,0),''),st(`${nl(v.c.reduce((s,x)=>s+x,0))} : ${v.c.length} ≈ ${nl(rondaf(v.c.reduce((s,x)=>s+x,0)/v.c.length,1))}`,rondaf(v.c.reduce((s,x)=>s+x,0)/v.c.length,1))],
  fouten:v=>[[rondaf(v.c.reduce((s,x)=>s+x,0),1),`Dat is de som. Deel nog door ${v.c.length}.`],[rondaf((Math.max(...v.c)+Math.min(...v.c))/2,1),'Je nam het midden van het hoogste en laagste cijfer. Tel alle cijfers mee.'],[rondaf(v.c.reduce((s,x)=>s+x,0)/(v.c.length+1),1),`Je deelde door ${v.c.length+1}. Je hebt ${v.c.length} cijfers.`]],
  anders:v=>`Tel alle ${v.c.length} cijfers op. Verdeel het totaal eerlijk over ${v.c.length} toetsen.`
});

// foute antwoorden: alleen positief, nooit gelijk aan het goede antwoord, geen dubbele
LDS.slice(NIEUW_KORT_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,10,22);
  if(l.fouten&&l.antw){ const f=l.fouten; l.fouten=v=>{ const a=l.antw(v); return f(v).filter((x,i,al)=>x[0]>0&&Math.abs(x[0]-a)>1e-9&&al.findIndex(y=>Math.abs(y[0]-x[0])<1e-9)===i) } } });

// ---------- Taalladder: de gewone toetstekst bij elke korte opgave (voorstel 3 van de verbeterslag) ----------
// Na 3 keer goed met de korte tekst geeft adaptief.js (taalladder) deze versie: dezelfde getallen, langere zinnen,
// en informatie die je niet nodig hebt (ruis). Zo groeit de leerling naar de taal van echte toetsen.
const LANG = {
  'X6.prijskaart':v=>`${bron('🏷️ Sportwinkel Sprint',`<p>${v.ding[0].toUpperCase()+v.ding.slice(1)}, nieuwe collectie: ${eur(v.p)}</p><p>Alleen deze week: ${v.k}% korting op alle artikelen.</p><p class="bronvoet">Gratis bezorgen vanaf € 25 · Ruilen binnen 30 dagen</p>`)}Daan heeft ${eur(v.p+20)} gespaard. Hij koopt de ${v.ding} deze week. Hoeveel moet hij betalen voor de ${v.ding}?`,
  'X6.bijbaan':v=>`${bron('🛒 Rooster supermarkt',`<p>Uurloon voor jouw leeftijd: ${eur(v.u)}</p><p>Zaterdag: ${tijdStr(v.b)} – ${tijdStr(v.e)}</p><p class="bronvoet">Personeelskorting 10% · Werkkleding krijg je van de winkel</p>`)}Sanne werkt zaterdag volgens het rooster. Ze krijgt alleen haar uurloon. Hoeveel euro verdient Sanne op zaterdag?`,
  'X7.btw':v=>`${bron('🧾 '+v.w,bronTabel(['Omschrijving','Bedrag'],[['Reparatie (arbeid en onderdelen), exclusief btw',eur(v.p)],['Btw 21%','…'],['Totaal te betalen','…']])+'<p class="bronvoet">Betalen kan met pinpas · Garantie 3 maanden</p>')}Op de bon staat de prijs nog zonder btw. Je moet ook 21% btw betalen. Welk bedrag moet je in totaal betalen?`,
  'X7.voordeel':v=>`${bron('🛒 Aanbiedingen deze week',bronTabel(['Verpakking','Prijs','Houdbaar tot'],v.n.map((n,i)=>[`${n} ${v.ding[0]}`,eur(n*v.per[i],true),['maart','juni','september'][i]])))}Voor het schoolkamp wil je zo goedkoop mogelijk inkopen. Het maakt niet uit hoeveel je er per pak krijgt. Bij welke verpakking betaal je het minst per ${v.ding[1]}?`,
  'X7.terras':v=>`${bron('🧱 Bouwmarkt · Tuin',`<p>Betontegel grijs, ${v.t[0]} × ${v.t[0]} cm, dikte 4,5 cm</p><p>Prijs per tegel: ${eur(v.t[0]===50?2.49:0.89,true)}</p>`)}Het terras achter het huis van Emma is ${v.l} meter lang en ${v.b} meter breed. Ze wil het hele terras betegelen met deze tegels. Hoeveel tegels heeft ze nodig?`,
  'X7.wandelkaart':v=>`${bron('🗺️ Wandelkaart Schoorlse Duinen',`<p>Schaal 1 : 25 000</p><p>Groene route: ${v.c} cm op de kaart</p><p class="bronvoet">Hoogste punt: 54 meter · Parkeren bij het bezoekerscentrum</p>`)}Je loopt de groene route. Op de kaart meet je hoe lang de route is. Hoeveel kilometer loop je in het echt?`,
  'X7.glazen':v=>`${bron('🥤 Verjaardagsfeest',`<p>In de koelkast: ${v.n} ${v.n===1?'fles':'flessen'} limonade van ${nl(v.L)} liter</p><p>Plastic bekers van ${v.g} ml</p><p class="bronvoet">Er komen 14 kinderen · Het feest duurt van 14:00 tot 17:00</p>`)}Je vult de bekers helemaal tot de rand. Hoeveel bekers kun je vullen met alle limonade?`,
  'X7.fietshuur':v=>`${bron('🚲 Fietsverhuur De Duinfiets',`<p>Huurprijs: ${eur(v.vast)} vast bedrag, plus ${eur(v.u,v.u%1!==0)} per begonnen uur</p><p class="bronvoet">Borg € 50 (krijg je terug) · Helm gratis</p>`)}Jamal huurt een fiets van 10:00 tot ${10+v.h}:00. Hij brengt de fiets op tijd terug. Hoeveel betaalt Jamal voor de huur?`,
  'X8.score':v=>`${bron('📝 Uitslag toets '+v.vak,bronTabel(['Aantal vragen','Goed','Tijd'],[[v.t,v.g,'50 minuten']])+'<p class="bronvoet">Voldoende vanaf 55% goed</p>')}Je wilt weten hoe goed je de toets hebt gemaakt. Hoeveel procent van alle vragen had je goed?`,
  'X8.verbruik':v=>`${bron('🛵 Ritje naar de kust',`<p>Kilometerteller bij vertrek: 12 480 km</p><p>Gereden: ${nl(v.k*v.l)} km · Getankt na de rit: ${nl(v.l)} liter</p><p class="bronvoet">Benzine: € 2,09 per liter</p>`)}Na de rit tank je de scooter weer helemaal vol. Hoeveel kilometer rijdt de scooter gemiddeld op 1 liter benzine?`,
  'X8.rit':v=>`${bron(v.w==='trein'?'🚆 Reisinformatie':v.w==='bus'?'🚌 Reisinformatie':'🚗 Routeplanner',`<p>Afstand: ${v.a} km</p><p>Gemiddelde snelheid: ${v.s} km per uur</p><p class="bronvoet">Vertrek om 8:15 · 2 tussenstops</p>`)}Je wilt weten hoe lang je onderweg bent. Hoeveel minuten duurt de rit volgens deze gegevens?`,
  'X8.bekers':v=>`${bron('🎉 Schoolfeest',`<p>Aanmeldingen: ${v.n} ${v.ding} nodig</p><p>Groothandel: ${v.ding} per doos van ${v.d} stuks</p><p class="bronvoet">Levering op vrijdag · Een doos kost € 4,75</p>`)}De feestcommissie wil genoeg ${v.ding} hebben voor iedereen. Je kunt alleen hele dozen kopen. Hoeveel dozen moet de commissie bestellen?`,
  'X8.recept':v=>`${bron('🍝 Recept voor '+v.p+' personen',`<p>${v.a} gram ${v.ing}</p><p>1 ui, 2 teentjes knoflook, 1 blik tomaten</p><p class="bronvoet">Bereidingstijd: 25 minuten</p>`)}Je kookt voor ${v.t} personen. Je wilt dat iedereen evenveel krijgt als in het recept. Hoeveel gram ${v.ing} heb je nodig?`,
  'X8.aquarium':v=>`${bron('🐠 Aquarium',`<p>Lengte ${v.l} cm, breedte ${v.b} cm, hoogte ${v.h} cm</p><p class="bronvoet">Glasdikte 6 mm · Geschikt voor 12 vissen</p>`)}Je vult het aquarium met water. Het water komt tot ${v.x} cm onder de rand. Hoeveel liter water zit er in het aquarium?`,
  'X7.temperatuur':v=>`${bron('🌡️ Weerbericht '+v.plaats,`<p>Vannacht −${v.k} °C, kans op gladheid</p><p>Vanmiddag ${v.w} °C, wind uit het zuidwesten</p>`)}Vroeg in de ochtend is het het koudst. In de middag is het het warmst. Hoeveel graden loopt de temperatuur op?`,
  'X7.dienstregeling':v=>`${bron('🚌 Lijn '+v.lijn,bronTabel(['Halte','Vertrek'],[['Station',tijdStr(v.v)],['Centrum',tijdStr(v.v+Math.floor(v.d/3))],['Ziekenhuis',tijdStr(v.a)]])+'<p class="bronvoet">Rijdt niet op zondag · Rolstoeltoegankelijk</p>')}Oma stapt in bij het station en gaat naar het ziekenhuis. Ze blijft in de bus zitten. Hoeveel minuten zit oma in de bus?`,
  'X7.schatten':v=>`${bron('🧺 Kassabon',bronTabel(['Artikel','Prijs'],[['chips',eur(v.p[0],true)],['drinken',eur(v.p[1],true)],['fruit',eur(v.p[2],true)],['koekjes',eur(v.p[3],true)]])+'<p class="bronvoet">Bonuskaart: 12 punten gespaard</p>')}Je wilt snel weten of je genoeg geld bij je hebt. Je rondt elke prijs af op hele euro’s. Hoeveel euro is het samen ongeveer?`,
  'X7.afstanden':v=>{ const pl=['Alkmaar','Heiloo','Castricum','Bergen']; return `${bron('🚲 Fietsafstanden in km',bronTabel(['',...pl],pl.map(x=>[x,...pl.map(y=>x===y?'–':afst(x,y))]))+'<p class="bronvoet">Via fietspaden · Bergen ligt aan zee</p>')}Lotte woont in ${v.a} en traint in ${v.b}. Ze fietst ${v.t} keer per week heen en weer. Hoeveel kilometer fietst ze per week?` },
  'X7.hek':v=>`${bron('🌳 Achtertuin',`<p>Rechthoekig, ${v.l} m lang en ${v.b} m breed</p><p>Poortje: ${v.p} m breed</p><p class="bronvoet">Hek: € 18 per meter · Grasveld in het midden</p>`)}Rond de hele tuin komt een hek. Bij het poortje komt geen hek. Hoeveel meter hek moet er komen?`,
  'X8.stroom':v=>`${bron('🔌 Energieverbruik',`<p>${v.n[0].toUpperCase()+v.n.slice(1)}: ${nl(v.w)} watt</p><p>Gebruik: ${v.u} uur per dag</p><p class="bronvoet">Energielabel A · Stroomprijs € 0,30 per kWh</p>`)}Je wilt weten hoeveel stroom het apparaat gebruikt. Hoeveel kWh gebruikt het in ${v.d} dagen?`,
  'X8.grafiek':v=>`${bron('📊 Bezoekers van de skatebaan per maand',FIG.staaf(v.m,v.w,{ymax:150,ys:10,yl:'bezoekers'})+'<p class="bronvoet">Geopend van 9:00 tot 21:00 · Toegang gratis</p>')}De gemeente vergelijkt de maanden. Hoeveel bezoekers scheelt het tussen ${MAAND_LANG[v.i]} en ${MAAND_LANG[v.j]}?`,
  'X8.gemiddeld':v=>`${bron('📒 Cijferlijst '+v.vak,bronTabel(['Toets',...v.c.map((x,i)=>i+1)],[['Cijfer',...v.c.map(x=>nl(x))],['Weging',...v.c.map(()=>'1')]]))}Alle toetsen tellen even zwaar. Wat is je gemiddelde cijfer voor ${v.vak}? Rond af op 1 decimaal.`
};
Object.entries(LANG).forEach(([id,f])=>{ if(LD[id]) LD[id].lang=f });
// procentmodel (dubbele getallenlijn) ook bij btw en procent goed (voorstel 5); in de lange versie blijft het weg
LD['X7.btw'].model=v=>({svg:FIG.dubbel(['procent','euro'],[[100,v.p],[121,null]]),tekst:'Zonder btw is 100%. Met btw is 121%.'});
LD['X8.score'].model=v=>({svg:FIG.dubbel(['vragen','procent'],[[v.t,100],[v.g,null]]),tekst:'Alle vragen samen zijn 100%.'});

// ===== Groep 5 t/m 8 (niveau 3-6): modellen, kleuren en tikken, denkvragen en cijferen stap voor stap =====
// Advies "Wat leren we van Junior Einstein", vervolg groep 5-8 (akkoord Sander 10-12-2026):
// 1. Modellen als plaatje bij breuken, procenten en verhoudingen: eerst met strook, dubbele getallenlijn of
//    verhoudingstabel, daarna zonder (zelfde opbouw als de beeldtreden van groep 3-4, zie `model` in vraag.js).
// 2. Kleuren en tikken in het model: "Kleur 3/4 van de strook", "Tik waar 0,7 op de getallenlijn staat".
// 3. Drie denkvragen: "Kies 2 getallen die samen 100 zijn", "Welke hoort er niet bij?" en "Welke is groter? Zonder uitrekenen."
// 4. Cijferen en staartdelen stap voor stap: het kind vult per kolom of per stap in en ziet bij een fout welke stap misging.
const NIEUW_G58_LDS=LDS.length;

// ---------- 1. modellen bij bestaande leerdoelen ----------
// Verhoudingstabel met lege vakjes (…) als model. Het vakje met het antwoord is altijd leeg.
// Een volle kolom die hetzelfde begint als een kolom met een leeg vakje (bijvoorbeeld 5% en p = 5) laten we weg: anders staat het antwoord er al.
function vtabModelRijen(ld,v){ const t=ld.tabel(v); const leeg=(ci,ri)=>t.leeg.some(l=>l[0]===ci&&l[1]===ri); const zoek=t.rijen.filter((c,ci)=>c.some((x,ri)=>leeg(ci,ri))).map(c=>c[0]);
  return t.rijen.map((c,ci)=>c.map((x,ri)=>leeg(ci,ri)?null:x)).filter(c=>!(c.every(x=>x!==null)&&zoek.includes(c[0]))) }
const vtabModel = ld => v => ({svg:vtabelHtml(ld.tabel(v).kop,vtabModelRijen(ld,v)),tekst:'Wat je boven doet, doe je ook onder.'});
['V03.tabel','V03.recept','V03.kaart','V04.schaal','V04.verhouding','V1.vtabel','V2.vtabel','V2.procent','V06.procentstijging'].forEach(id=>{ if(LD[id]&&LD[id].tabel) LD[id].model=vtabModel(LD[id]) });
// strook in n gelijke stukken, t stukken gekleurd, het geheel erboven
const breukModel = (t,n,geheel) => ({svg:FIG.balk(Array.from({length:n},(_,i)=>({w:1,label:'',k:i<t?'a':'zacht'})),geheel),tekst:`Verdeel ${geheel} in ${n} gelijke stukken. Hoeveel is 1 stuk?`});
// dubbele getallenlijn: boven procent, onder het getal; ? is wat je zoekt
const procentModel = (p,geheel,onder) => ({svg:FIG.dubbel(['procent',onder],[[p,null],[100,geheel]]),tekst:'De hele lijn is 100%. Zoek eerst een handig stuk, zoals 10% of 50%.'});
// G1.breukvan en G04.breukvan: de strook was altijd te zien; nu alleen als model in het begin, daarna de kale vraag
LD['G1.breukvan'].model=v=>breukModel(v.t,v.n,nl(v.tot)); delete LD['G1.breukvan'].fig;
LD['G04.breukvan'].model=v=>breukModel(v.t,v.n,`${v.tot} ${v.m}`); delete LD['G04.breukvan'].fig;
LD['V1.procent'].model=v=>procentModel(v.p,v.x,'euro');
LD['V05.anker'].model=v=>procentModel(v.p,v.a,'getal');
LD['V06.procentvan'].model=v=>procentModel(v.p,v.g,'getal');
LD['V04.korting'].model=v=>{ const n=v.k==='helft'?2:4; return {svg:FIG.balk(Array.from({length:n},(_,i)=>({w:1,label:i===0?'korting':'',k:i===0?'zacht':'a'})),`€ ${v.p}`),tekst:`Verdeel € ${v.p} in ${n} gelijke stukken.`} };
LD['V1.verdelen'].model=v=>({svg:FIG.balk(Array.from({length:v.a+v.b},(_,i)=>({w:1,label:'',k:i<v.a?'a':'b',onder:i===0?v.n1:i===v.a?v.n2:''})),eur(v.tot)),tekst:`${v.a} stukken voor ${v.n1} en ${v.b} voor ${v.n2}. Alle stukken zijn even groot.`});
LD['V03.perstuk'].model=v=>({svg:vtabelHtml(['aantal','prijs (€)'],[[v.a,v.a*v.p],[1,null],[v.b,null]]),tekst:'Reken eerst terug naar 1.'});
LD['G2.breukkomma'].model=v=>({svg:FIG.strook(v.t,v.n)+(v.naar==='procent'?FIG.lijn(0,100,100/v.n,[],v.n):FIG.lijn(0,1,1/v.n,[],v.n)),tekst:v.naar==='procent'?'De hele strook is 100%.':'De hele strook is 1.'});

// ---------- 2. kleuren in de strook ----------
function kleurBreukLD(id,niv,naam,paren,maal){
  L({id,niv,dom:'G',sub:'breuken',naam,verwar:['G03.breuk'],
    uitleg:'De noemer (onder de streep) zegt in hoeveel gelijke delen je het geheel verdeelt. De teller (boven de streep) zegt hoeveel van die delen je neemt. Heeft de strook meer stukken? Kijk dan eerst hoeveel stukken bij één deel horen.',
    gen(r){ const [t,b]=r.pick(paren); let m=r.pick(maal); while(b*m>12) m--; return {t,b,m,n:b*m,doel:t*m} },
    vraag:v=>`Een strook heeft ${v.n} gelijke stukken. Hoeveel stukken kleur je voor ${breuk(v.t,v.b)} van de strook?`,
    fig:v=>FIG.strook(0,v.n),
    antw:v=>v.doel,
    stappen:v=>[st(`${v.n} stukken : ${v.b} = ${v.m} ${v.m===1?'stuk':'stukken'} voor ${breuk(1,v.b)}`,v.m),st(`${breuk(v.t,v.b)} is ${v.t} × ${v.m} = ${v.doel} stukken`,v.doel)],
    fouten:v=>[[v.t,v.m>1?`Je nam de teller (${v.t}). Maar de strook heeft ${v.n} stukken, niet ${v.b}. Bij ${breuk(1,v.b)} horen ${v.m} stukken.`:'Kijk nog eens naar de teller.'],[v.n-v.doel,'Dat is het deel dat wit blijft.'],[v.b,'Dat is de noemer. Die zegt in hoeveel delen je verdeelt, niet hoeveel je kleurt.']],
    anders:v=>({tekst:`Zet een streep na elke ${v.m} ${v.m===1?'stuk':'stukken'}. Dan heb je ${v.b} gelijke delen. Kleur er ${v.t}.`,svg:FIG.balk(Array.from({length:v.b},(_,i)=>({w:1,label:`${v.m}`,k:i<v.t?'a':'zacht'})),`${v.n} stukken`)}),
    kleur:v=>({n:v.n,doel:v.doel,vraag:`Kleur <b>${breuk(v.t,v.b)}</b> van de strook.`,uitleg:`De strook heeft ${v.n} stukken. ${breuk(1,v.b)} is ${v.m} ${v.m===1?'stuk':'stukken'}, dus ${breuk(v.t,v.b)} is ${v.doel} stukken.`})
  });
}
kleurBreukLD('G03.kleurbreuk',3,'Kleur een breuk van de strook',[[1,2],[1,4],[3,4],[1,3],[2,3],[1,5],[2,5],[3,5]],[1,1,2]);
kleurBreukLD('G04.kleurbreuk',4,'Kleur een breuk: meer stukken dan de noemer',[[1,2],[3,4],[2,3],[1,3],[2,5],[3,5],[4,5],[1,6],[5,6],[3,8]],[2,2,3,4]);
L({id:'V05.kleurprocent',niv:5,dom:'V',sub:'procent',naam:'Kleur een percentage van de strook',verwar:['V1.procent'],
  uitleg:'De hele strook is 100%. Reken eerst uit hoeveel procent één stuk is. Daarna weet je hoeveel stukken je kleurt.',
  gen(r){ const n=r.pick([4,5,10,20]); const stap=100/n; const k=r.int(1,n-1); return {n,p:k*stap,doel:k} },
  vraag:v=>`Een strook van 100% heeft ${v.n} gelijke stukken. Hoeveel stukken kleur je voor ${v.p}%?`,
  fig:v=>FIG.strook(0,v.n,'100%'),
  antw:v=>v.doel,
  stappen:v=>[st(`1 stuk is 100% : ${v.n} = ${nl(100/v.n)}%`,100/v.n),st(`${v.p}% : ${nl(100/v.n)}% = ${v.doel} stukken`,v.doel)],
  fouten:v=>[[v.p/10,v.n===10?'':`Dat klopt alleen als de strook 10 stukken heeft. Deze strook heeft er ${v.n}.`],[v.n-v.doel,'Dat is het deel dat wit blijft.'],[v.p,'Dat is het percentage, niet het aantal stukken.']].filter(f=>f[1]),
  anders:v=>`Eén stuk is 100% : ${v.n} = ${nl(100/v.n)}%. Tel dan door: ${Array.from({length:Math.min(v.doel,6)},(_,i)=>nl((i+1)*100/v.n)+'%').join(', ')}${v.doel>6?', …':''}.`,
  kleur:v=>({n:v.n,doel:v.doel,vraag:`Kleur <b>${v.p}%</b> van de strook.`,schaal:['0%','50%','100%'],uitleg:`Eén stuk is ${nl(100/v.n)}%. Voor ${v.p}% kleur je ${v.doel} van de ${v.n} stukken.`})
});

// ---------- 2b. tikken op de getallenlijn ----------
// lijn van a tot b in n gelijke stukken; labels: {streepje: tekst}; doel; tol = hoe ver je ernaast mag tikken
function tikLijnLD(def,maak){
  L(Object.assign({dom:'G',
    gen:maak,
    vraag:v=>`Welk getal hoort bij de pijl?`,
    fig:v=>FIG.lijn(v.a,v.b,(v.b-v.a)/v.n,[{x:v.doel,label:'▼'}],v.elke),
    antw:v=>v.doel,
    stappen:v=>[st(`Van ${nl(v.a)} tot ${nl(v.a+v.elke*(v.b-v.a)/v.n)} zijn ${v.elke} stukken, dus één streepje is ${nl((v.b-v.a)/v.n)}`,rondaf((v.b-v.a)/v.n,6)),st(`De pijl staat bij ${v.doelTekst}`,v.doel)],
    fouten:v=>{ const s=(v.b-v.a)/v.n; return [[rondaf(v.doel+s,6),'Tel de streepjes nog eens vanaf het begin. Je zit er één streepje naast.'],[rondaf(v.doel-s,6),'Tel de streepjes nog eens vanaf het begin. Je zit er één streepje naast.'],[rondaf(v.a+(v.doel-v.a)/s,6),`Je telde de streepjes, maar elk streepje is ${nl(s)}, niet 1.`]] },
    anders:v=>`Kijk eerst hoeveel één streepje is: ${nl((v.b-v.a)/v.n)}. ${v.doelTekst} ligt ${v.uitlegPlek}.`,
    tiklijn:v=>{ const s=(v.b-v.a)/v.n, labels={}; for(let k=0;k<=v.n;k+=v.elke) labels[k]=nl(rondaf(v.a+k*s,6));
      return {a:v.a,b:v.b,n:v.n,labels,doel:v.doel,tol:v.tol,dec:v.dec,doelTekst:v.doelTekst,vraag:`Tik op de getallenlijn waar <b>${v.doelTekst}</b> staat.`,
        uitleg:`Eén streepje is ${nl(s)}. ${v.doelTekst} ligt ${v.uitlegPlek}. Kijk naar het groene pijltje.`} }
  },def));
}
const plekTekst = (doel,s,a) => { const k=(doel-a)/s; return Math.abs(k-Math.round(k))<1e-9?`precies op het streepje van ${nl(doel)}`:`tussen ${nl(rondaf(a+Math.floor(k)*s,6))} en ${nl(rondaf(a+Math.ceil(k)*s,6))}` };
tikLijnLD({id:'G03.tiklijn',niv:3,sub:'getalbegrip',naam:'Getallen tot 1000 op de getallenlijn',verwar:['G03.plaatswaarde'],
  uitleg:'Kijk eerst hoeveel één streepje is: tel de stukken tussen twee getallen die erbij staan. Ligt je getal precies tussen twee streepjes? Dan zit het in het midden.'},
  r=>{ const groot=r.ja(.5); const a=0,b=1000,n=groot?10:20,elke=groot?5:10; const doel=r.stap(50,950,50); return {a,b,n,elke,doel,tol:groot?25:18,dec:0,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,(b-a)/n,a)} });
tikLijnLD({id:'G04.tiklijn',niv:4,sub:'komma',naam:'Kommagetallen op de getallenlijn',verwar:['G04.kommageld'],dec:1,
  uitleg:'Tussen 0 en 1 liggen tienden: 0,1 en 0,2 en zo verder tot 0,9. Kijk eerst hoeveel één streepje is.'},
  r=>{ const twee=r.ja(.4); const b=twee?2:1,n=twee?20:10; let doel; do{ doel=rondaf(r.int(1,n-1)/10,1) }while(doel===1); return {a:0,b,n,elke:10,doel,tol:.03,dec:2,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,.1,0)} });
const LIJN_BREUKEN=[[1,2],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,10],[3,10],[7,10],[9,10]];
tikLijnLD({id:'G05.tiklijn',niv:5,sub:'breuken',naam:'Breuken en kommagetallen op de getallenlijn',verwar:['G2.breukkomma','G05.kommavergelijk'],dec:2,
  uitleg:'Een breuk is ook een getal op de getallenlijn. 1/4 ligt op een kwart van de weg van 0 naar 1, dus bij 0,25. Reken de breuk om naar een kommagetal als dat helpt.'},
  r=>{ const [t,n]=r.pick(LIJN_BREUKEN); const alsBreuk=r.ja(.6); const doel=t/n; return {a:0,b:1,n:10,elke:10,doel,tol:.025,dec:2,doelTekst:alsBreuk?`${t}/${n}`:nl(doel),
    uitlegPlek:(alsBreuk?`(dat is ${nl(doel)}) `:'')+plekTekst(doel,.1,0)} });
tikLijnLD({id:'G06.tiklijn',niv:6,sub:'getalbegrip',naam:'Grote getallen, honderdsten en negatieve getallen op de getallenlijn',verwar:['G06.midden'],negatief:true,dec:2,
  uitleg:'Kijk eerst waar de lijn begint en eindigt, en hoeveel één streepje is. Onder nul tel je naar links: −3 ligt links van −2.'},
  r=>{ const soort=r.pick(['groot','honderdste','negatief']);
    if(soort==='groot'){ const a=r.int(1,8)*1000, b=a+1000; const doel=a+r.stap(50,950,50); return {a,b,n:10,elke:5,doel,tol:25,dec:0,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,100,a)} }
    if(soort==='honderdste'){ const doel=rondaf(r.int(1,19)/100,2); return {a:0,b:.2,n:20,elke:10,doel,tol:.004,dec:3,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,.01,0)} }
    let doel; do{ doel=r.int(-9,9) }while(doel===0); return {a:-10,b:10,n:20,elke:10,doel,tol:.25,dec:1,doelTekst:nl(doel),uitlegPlek:plekTekst(doel,1,-10)} });

// ---------- 3. denkvragen ----------
// 3a. Kies twee getallen die samen ... zijn. Er is precies één goed paar; één afleider past bij de bekende denkfout.
// schaal: getallen in hele eenheden (100 = 1,00), toon: zo staat het getal in beeld
function kies2LD(def,maak){
  L(Object.assign({dom:'G',sub:'bewerkingen',
    gen(r){ for(let poging=0;poging<50;poging++){ const g=maak(r); const lijst=[g.a,g.doel-g.a].concat(g.extra); if(new Set(lijst).size!==lijst.length) continue;
        let paren=0; for(let i=0;i<lijst.length;i++) for(let j=i+1;j<lijst.length;j++) if(lijst[i]+lijst[j]===g.doel) paren++;
        if(paren!==1) continue; const volg=r.shuffle(lijst.map((w,i)=>i)); return Object.assign(g,{lijst:volg.map(i=>lijst[i]),paar:[volg.indexOf(0),volg.indexOf(1)]}) }
      throw new Error('kies2: geen unieke opgave') },
    vraag:v=>`Welk getal hoort bij <b>${v.toon(v.a)}</b> om samen <b>${v.toon(v.doel)}</b> te maken?`,
    antw:v=>rondaf((v.doel-v.a)/v.schaal,4),
    stappen:v=>{ const t=v.sprong, a1=Math.ceil((v.a+1)/t)*t-v.a, rest=v.doel-v.a-a1;
      return [st(`Vul ${v.toon(v.a)} aan tot ${v.toon(v.a+a1)}: dat is ${v.toon(a1)} erbij`,rondaf(a1/v.schaal,4)),st(`Van ${v.toon(v.a+a1)} naar ${v.toon(v.doel)} is ${v.toon(rest)}`,rondaf(rest/v.schaal,4)),st(`Samen erbij: ${v.toon(a1)} + ${v.toon(rest)} = ${v.toon(a1+rest)}`,rondaf((a1+rest)/v.schaal,4))] },
    fouten:v=>[[rondaf(v.mis/v.schaal,4),`Kijk goed: ${v.toon(v.a)} + ${v.toon(v.mis)} = ${v.toon(v.a+v.mis)}, niet ${v.toon(v.doel)}. Het laatste cijfer (dat geen 0 is) vult aan tot 10, de cijfers ervoor maar tot 9.`],
      [rondaf((v.doel-v.a-v.sprong)/v.schaal,4),`Tel na: ${v.toon(v.a)} + ${v.toon(v.doel-v.a-v.sprong)} = ${v.toon(v.doel-v.sprong)}. Dat is ${v.toon(v.sprong)} te weinig.`],
      [rondaf((v.doel+v.a)/v.schaal,4),`Je hebt ${v.toon(v.a)} bij ${v.toon(v.doel)} opgeteld. Je zoekt wat er nog bij moet: ${v.toon(v.a)} + … = ${v.toon(v.doel)}.`]],
    anders:v=>`Vul eerst aan tot een rond getal: ${v.toon(v.a)} + ${v.toon(Math.ceil((v.a+1)/v.sprong)*v.sprong-v.a)} = ${v.toon(Math.ceil((v.a+1)/v.sprong)*v.sprong)}. Daarna is de rest makkelijk.`,
    kies2:v=>({getallen:v.lijst.map(w=>({w,t:v.toon(w)})),doel:v.doel,paar:v.paar,toon:v.toon,mis:[v.a+v.mis,'Dat is de bekende valkuil: elk cijfer los aanvullen tot 10 geeft er één te veel.'],
      vraag:`Kies twee getallen die samen <b>${v.toon(v.doel)}</b> zijn.`,uitleg:`${v.toon(v.lijst[v.paar[0]])} + ${v.toon(v.lijst[v.paar[1]])} = ${v.toon(v.doel)}.`})
  },def));
}
// valkuil bij aanvullen: 100 − 35 → 75 (de eenheden en tientallen elk tot 10 aanvullen); in eenheden: doel + sprong − a
const k2Toon = schaal => w => nl(rondaf(w/schaal,4));
kies2LD({id:'G03.samen',niv:3,naam:'Denkvraag: welke twee zijn samen 100?',verwar:['G03.aanvullen'],
  uitleg:'Twee getallen die samen 100 zijn: de eenheden maken samen 10, en de tientallen samen 90. Dus 35 + 65 = 100, niet 35 + 75.'},
  r=>{ let a; do{ a=r.int(11,89) }while(a%10===0); const doel=100; const mis=110-a; const extra=[mis]; while(extra.length<4){ const x=r.int(11,89); if(x!==a&&x!==doel-a&&!extra.includes(x)) extra.push(x) }
    return {a,doel,mis,extra,schaal:1,sprong:10,toon:k2Toon(1)} });
kies2LD({id:'G04.samen',niv:4,naam:'Denkvraag: welke twee zijn samen 1000?',verwar:['G04.groot'],
  uitleg:'Twee getallen die samen 1000 zijn: de tientallen maken samen 10 tientallen, de honderdtallen samen 9. Dus 350 + 650 = 1000, niet 350 + 750.'},
  r=>{ let a; do{ a=r.int(11,89)*10 }while(a%100===0); const doel=1000; const mis=1100-a; const extra=[mis]; while(extra.length<4){ const x=r.int(11,89)*10; if(x!==a&&x!==doel-a&&!extra.includes(x)&&x%100) extra.push(x) }
    return {a,doel,mis,extra,schaal:1,sprong:100,toon:k2Toon(1)} });
kies2LD({id:'G05.samen',niv:5,sub:'komma',naam:'Denkvraag: welke twee kommagetallen zijn samen 1?',verwar:['G05.kommavergelijk'],dec:2,
  uitleg:'Twee kommagetallen die samen 1 zijn: de honderdsten maken samen 10 honderdsten, de tienden samen 9. Dus 0,35 + 0,65 = 1, niet 0,35 + 0,75.'},
  r=>{ let a; do{ a=r.int(11,89) }while(a%10===0); const doel=100; const mis=110-a; const extra=[mis]; while(extra.length<4){ const x=r.int(11,89); if(x!==a&&x!==doel-a&&!extra.includes(x)&&x%10) extra.push(x) }
    return {a,doel,mis,extra,schaal:100,sprong:10,toon:k2Toon(100)} });
kies2LD({id:'G06.samen',niv:6,sub:'komma',naam:'Denkvraag: welke twee kommagetallen zijn samen 10?',verwar:['G06.kommaminus'],dec:1,
  uitleg:'Twee kommagetallen die samen 10 zijn: de tienden maken samen 1 hele, de helen samen 9. Dus 3,7 + 6,3 = 10, niet 3,7 + 7,3.'},
  r=>{ let a; do{ a=r.int(11,89) }while(a%10===0); const doel=100; const mis=110-a; const extra=[mis]; while(extra.length<4){ const x=r.int(11,89); if(x!==a&&x!==doel-a&&!extra.includes(x)&&x%10) extra.push(x) }
    return {a,doel,mis,extra,schaal:10,sprong:10,toon:k2Toon(10)} });

// 3b. Welke hoort er niet bij? Drie kaarten zijn evenveel waard, één niet. De vreemde eend is een bekende denkfout.
function nietBijLD(def,maak){
  L(Object.assign({dom:'G',
    gen(r){ const g=maak(r); const volg=r.shuffle([0,1,2,3]); return {kaarten:volg.map(i=>g.kaarten[i]),waarden:volg.map(i=>g.waarden[i]),fout:volg.indexOf(3),reden:g.reden,waarde:g.waarden[0]} },
    vraag:v=>`Drie van deze vier zijn evenveel waard. Welke hoort er niet bij?`,
    opties:v=>v.kaarten.map((k,i)=>[k,i===v.fout,i===v.fout?'':`Deze is ${nl(v.waarde)}, net als twee andere. ${v.reden}`]),
    anders:v=>`Reken elke kaart om naar hetzelfde soort getal. ${v.reden}`,
    nietbij:v=>({kaarten:v.kaarten,fout:v.fout,vraag:'Drie van deze vier zijn evenveel waard. Welke hoort er <b>niet</b> bij?',
      uitleg:`${v.kaarten.filter((k,i)=>i!==v.fout).join(', ').replace(/, ([^,]*)$/,' en $1')} zijn allemaal ${nl(v.waarde)}. ${v.reden}`})
  },def));
}
const KEER_PAREN={12:[[2,6],[3,4],[1,12]],16:[[2,8],[4,4],[1,16]],18:[[2,9],[3,6],[1,18]],20:[[2,10],[4,5],[1,20]],24:[[3,8],[4,6],[2,12]],30:[[3,10],[5,6],[2,15]],36:[[4,9],[6,6],[3,12]],40:[[4,10],[5,8],[2,20]]};
nietBijLD({id:'G03.nietbij',niv:3,sub:'bewerkingen',naam:'Denkvraag: welke som hoort er niet bij?',verwar:['G03.keer','G03.splitskeer'],
  uitleg:'Reken elke som uit, of kijk slim: 3 × 8 en 6 × 4 zijn hetzelfde, want 6 is het dubbele van 3 en 4 de helft van 8.'},
  r=>{ const P=+r.pick(Object.keys(KEER_PAREN)); const p=r.shuffle(KEER_PAREN[P]); let x,y; do{ x=r.int(2,9); y=r.int(2,9) }while(x*y===P||Math.abs(x*y-P)>4);
    return {kaarten:p.map(([a,b])=>`${a} × ${b}`).concat([`${x} × ${y}`]),waarden:[P,P,P,x*y],reden:`${x} × ${y} = ${x*y}.`} });
nietBijLD({id:'G04.nietbij',niv:4,sub:'bewerkingen',naam:'Denkvraag: welke deelsom hoort er niet bij?',verwar:['G04.deelsom'],
  uitleg:'Bij delen mag je beide getallen even vaak verdubbelen of halveren: 48 : 6 = 24 : 3 = 16 : 2. De uitkomst blijft hetzelfde.'},
  r=>{ const q=r.int(3,9); const ds=r.shuffle([2,3,4,5,6,7,8,9]).slice(0,3); let d2,x; do{ d2=r.int(2,9); x=r.int(3,9) }while(x===q||ds.includes(d2)&&x===q);
    return {kaarten:ds.map(d=>`${q*d} : ${d}`).concat([`${x*d2} : ${d2}`]),waarden:[q,q,q,x],reden:`${x*d2} : ${d2} = ${x}.`} });
// breuk, kommagetal en procent; de vreemde eend is een bekende denkfout
const NB_BREUKEN5=[[1,2],[1,4],[3,4],[1,5],[2,5],[3,5],[4,5],[1,10],[3,10]], NB_BREUKEN6=[[1,8],[3,8],[5,8],[7,8],[1,20],[3,20],[7,20],[9,20],[3,25]];
function nbBreuk(r,lijst){
  const [t,n]=r.pick(lijst); const w=t/n; const [k,k2]=r.shuffle([2,3,4,5].filter(k=>n*k<=50));
  const proc=Math.abs(100*w-Math.round(100*w))<1e-9?nl(100*w)+'%':null;
  let gelijk=[breuk(t,n),breuk(t*k,n*k)].concat(k2?[breuk(t*k2,n*k2)]:[]); const komma=Math.abs(w*1000-Math.round(w*1000))<1e-9?nl(w):null;
  if(komma) gelijk.push(komma); if(proc) gelijk.push(proc); gelijk=r.shuffle(gelijk).slice(0,3);
  const vals=[[breuk(t+1,n+1),`${breuk(t+1,n+1)} is niet gelijk aan ${breuk(t,n)}: je mag niet bij teller en noemer hetzelfde getal optellen, alleen vermenigvuldigen.`,(t+1)/(n+1)],
    [nl(t/10),`${nl(t/10)} is niet gelijk aan ${breuk(t,n)}: de teller is niet zomaar het aantal tienden.`,t/10],
    [`${t}${n}%`,`${t}${n}% is niet gelijk aan ${breuk(t,n)}: je mag de teller en de noemer niet achter elkaar zetten.`,+(`${t}${n}`)/100]].filter(x=>Math.abs(x[2]-w)>1e-9&&x[2]<=1.5);
  const [kaart,reden,wv]=r.pick(vals);
  return {kaarten:gelijk.concat([kaart]),waarden:[w,w,w,wv],reden};
}
nietBijLD({id:'G05.nietbij',niv:5,sub:'breuken',naam:'Denkvraag: breuk, kommagetal of procent: welke hoort er niet bij?',verwar:['G2.breukkomma'],
  uitleg:'Een breuk, een kommagetal en een procent kunnen hetzelfde getal zijn: 1/4 = 0,25 = 25%. Reken alles om naar hetzelfde soort getal, dan zie je welke anders is.'},
  r=>nbBreuk(r,NB_BREUKEN5));
nietBijLD({id:'G06.nietbij',niv:6,sub:'breuken',naam:'Denkvraag: lastige breuken: welke hoort er niet bij?',verwar:['G2.breukkomma'],
  uitleg:'Reken alles om naar een kommagetal. Een breuk deel je: 3/8 = 3 : 8 = 0,375. Een procent deel je door 100: 37,5% = 0,375.'},
  r=>nbBreuk(r,NB_BREUKEN6));

// 3c. Welke is groter? Zonder uitrekenen. Het antwoord volgt uit de echte waarden; de reden legt uit hoe je het ziet zonder te rekenen.
function vergelijkLD(def,maak){
  L(Object.assign({dom:'G',sub:'bewerkingen',
    gen(r){ const g=maak(r); const om=r.ja(.5); const [L1,R1,wl,wr]=om?[g.r,g.l,g.wr,g.wl]:[g.l,g.r,g.wl,g.wr]; return {links:L1,rechts:R1,wl,wr,reden:g.reden} },
    vraag:v=>`Welke is groter? Reken het niet uit, maar kijk slim.<br>Links: <b>${v.links}</b> · Rechts: <b>${v.rechts}</b>`,
    opties:v=>{ const j=vglJuist(v); return VGL_KEUZES.map((t,i)=>[t,i===j,i===j?'':v.reden]) },
    anders:v=>v.reden,
    vergelijk:v=>({links:v.links,rechts:v.rechts,juist:vglJuist(v),vraag:'Welke is groter? Reken het <b>niet</b> uit, maar kijk slim.',reden:v.reden})
  },def));
}
const vglJuist = v => Math.abs(v.wl-v.wr)<1e-9?1:v.wl>v.wr?0:2;
vergelijkLD({id:'G03.vergelijk',niv:3,naam:'Denkvraag: welke som is groter, zonder uitrekenen?',verwar:['G03.cijferen'],
  uitleg:'Vergelijk de getallen in de twee sommen. Is één getal meer en het andere evenveel minder? Dan is de uitkomst bij plus hetzelfde.'},
  r=>{ const a=r.int(21,79),b=r.int(21,79),k=r.int(1,5); const soort=r.pick(['gelijk','meer','min']);
    if(soort==='gelijk') return {l:`${a} + ${b}`,r:`${a+k} + ${b-k}`,wl:a+b,wr:a+b,reden:`${a+k} is ${k} meer dan ${a}, en ${b-k} is ${k} minder dan ${b}. Dat heft elkaar op: ze zijn even groot.`};
    if(soort==='meer') return {l:`${a} + ${b}`,r:`${a} + ${b+k}`,wl:a+b,wr:a+b+k,reden:`Het eerste getal is hetzelfde. ${b+k} is meer dan ${b}, dus ${a} + ${b+k} is groter.`};
    const g=a+b+20; return {l:`${g} − ${b}`,r:`${g} − ${b+k}`,wl:g-b,wr:g-b-k,reden:`Je begint bij hetzelfde getal. Bij ${g} − ${b+k} haal je er meer af, dus blijft er minder over. ${g} − ${b} is groter.`} });
vergelijkLD({id:'G04.vergelijk',niv:4,naam:'Denkvraag: keer en delen vergelijken, zonder uitrekenen',verwar:['G04.deelsom'],
  uitleg:'Bij keer: verdubbel je het ene getal en halveer je het andere, dan blijft de uitkomst hetzelfde. Bij delen: deel je door een groter getal, dan wordt de uitkomst kleiner.'},
  r=>{ const soort=r.pick(['dubbel','meer','delen']);
    if(soort==='dubbel'){ const a=r.int(3,15),b=r.int(2,9)*2; return {l:`${a} × ${b}`,r:`${2*a} × ${b/2}`,wl:a*b,wr:a*b,reden:`${2*a} is het dubbele van ${a}, en ${b/2} is de helft van ${b}. Verdubbelen en halveren heft elkaar op: ze zijn even groot.`} }
    if(soort==='meer'){ const a=r.int(11,29),b=r.int(3,9); return {l:`${a} × ${b}`,r:`${a+1} × ${b}`,wl:a*b,wr:(a+1)*b,reden:`${a+1} × ${b} is ${b} meer dan ${a} × ${b}: je hebt één groepje van ${b} extra.`} }
    const d=r.int(2,6),k=r.int(1,3),n=d*(d+k)*r.int(2,4); return {l:`${n} : ${d}`,r:`${n} : ${d+k}`,wl:n/d,wr:n/(d+k),reden:`Je verdeelt hetzelfde getal. Over meer groepjes verdelen geeft kleinere groepjes, dus ${n} : ${d} is groter.`} });
vergelijkLD({id:'G05.vergelijk',niv:5,sub:'komma',naam:'Denkvraag: rekenen met kommagetallen vergelijken, zonder uitrekenen',verwar:['G05.keersom'],
  uitleg:'Keer een getal kleiner dan 1 maakt het kleiner. Keer een getal groter dan 1 maakt het groter. Keer 0,5 is hetzelfde als delen door 2.'},
  r=>{ const soort=r.pick(['half','kleiner','groter']); const a=r.int(12,96)*2;
    if(soort==='half') return {l:`0,5 × ${a}`,r:`${a} : 2`,wl:a/2,wr:a/2,reden:`0,5 is de helft. De helft van ${a} nemen is hetzelfde als ${a} delen door 2: ze zijn even groot.`};
    const f=r.pick([0.9,0.8,0.99]); if(soort==='kleiner') return {l:`${nl(f)} × ${a}`,r:`${a}`,wl:f*a,wr:a,reden:`${nl(f)} is kleiner dan 1. Keer een getal kleiner dan 1 wordt de uitkomst kleiner dan ${a}.`};
    const g=r.pick([1.1,1.2,1.5]); return {l:`${nl(g)} × ${a}`,r:`${a}`,wl:g*a,wr:a,reden:`${nl(g)} is groter dan 1. Keer een getal groter dan 1 wordt de uitkomst groter dan ${a}.`} });
vergelijkLD({id:'G06.vergelijk',niv:6,sub:'breuken',naam:'Denkvraag: breuken en procenten vergelijken, zonder uitrekenen',verwar:['G2.breukkomma','V06.procentvan'],
  uitleg:'Maak het vergelijkbaar: van hetzelfde getal is een groter deel ook meer. Weet ook: 40% van 80 is hetzelfde als 80% van 40.'},
  r=>{ const soort=r.pick(['wissel','breukproc','derde']);
    if(soort==='wissel'){ const [p,q]=r.pick([[40,80],[20,50],[30,60],[25,40],[10,90]]); return {l:`${p}% van ${q}`,r:`${q}% van ${p}`,wl:p*q/100,wr:p*q/100,reden:`${p}% van ${q} is ${p} × ${q} : 100, en ${q}% van ${p} is ${q} × ${p} : 100. Dat is hetzelfde: ze zijn even groot.`} }
    const g=r.pick([60,80,120,200,240]);
    if(soort==='breukproc'){ const [t,n,p]=r.pick([[3,4,70],[3,4,80],[1,2,45],[1,2,55],[2,5,35],[2,5,45],[1,4,30],[1,4,20]]); const w=100*t/n;
      return {l:`${breuk(t,n)} van ${g}`,r:`${p}% van ${g}`,wl:t*g/n,wr:p*g/100,reden:`${breuk(t,n)} is ${nl(w)}%. Van hetzelfde getal ${g} is ${nl(Math.max(w,p))}% meer dan ${nl(Math.min(w,p))}%.`} }
    return {l:`${breuk(1,3)} van ${g*3/2}`,r:`30% van ${g*3/2}`,wl:g/2,wr:.3*g*3/2,reden:`${breuk(1,3)} is ongeveer 33%. Dat is meer dan 30%, dus ${breuk(1,3)} van ${g*3/2} is groter.`} });

// ---------- 4. cijferen en staartdelen stap voor stap ----------
const cijfersVan = n => String(n).split('').map(Number);
const PLAATS=['eenheden','tientallen','honderdtallen','duizendtallen','tienduizendtallen'];
// optellen en aftrekken onder elkaar: één vakje per cijfer van de uitkomst, van rechts naar links invullen
function onderElkaar(a,b,op){
  const u=op==='+'?a+b:a-b, n=String(Math.max(a,u)).length, da=cijfersVan(a), db=cijfersVan(b), du=cijfersVan(u);
  const pad=(d)=>Array(n-d.length).fill(null).concat(d);
  const A=pad(da),B=pad(db),U=pad(du); const velden=[]; let over=0;
  for(let k=0;k<du.length;k++){ const c=n-1-k, x=A[c]||0, y=B[c]||0; let tekst;
    if(op==='+'){ const s=x+y+over; tekst=`${PLAATS[k]}: ${x} + ${y}${over?' + 1 (onthouden)':''} = ${s}. Je schrijft ${s%10} op${s>=10?' en onthoudt 1':''}.`; over=s>=10?1:0 }
    else { const xx=x-over; const leen=xx<y;
      if(xx<0) tekst=`${PLAATS[k]}: hier staat 0 en je hebt er al 1 uitgeleend. Leen 10 van de ${PLAATS[k+1]}: 10 − 1 = 9, en 9 − ${y} = ${9-y}.`;
      else tekst=`${PLAATS[k]}: ${over?`${x} − 1 (uitgeleend) = ${xx}. `:''}${leen?`${xx} − ${y} kan niet, dus je leent 10 van de ${PLAATS[k+1]}: ${xx+10} − ${y} = ${xx+10-y}.`:`${xx} − ${y} = ${xx-y}.`}`;
      over=leen?1:0 }
    velden.push({juist:U[c],uitleg:tekst,mis:op==='+'?'onthouden':'lenen'}) }
  const rij=(d,teken='')=>`<tr><td class="op">${teken}</td>${d.map(x=>`<td>${x==null?'':x}</td>`).join('')}</tr>`;
  const html=`<table class="cftab">${op==='+'?`<tr class="onth"><td></td>${Array(n).fill(0).map((_,c)=>`<td>${c<n-1?'<input class="conth" maxlength="1" inputmode="numeric" aria-label="Onthouden">':''}</td>`).join('')}</tr>`:''}${rij(A)}${rij(B,op)}<tr class="uit"><td></td>${U.map((x,c)=>`<td>${x==null?'':cvak(n-1-c)}</td>`).join('')}</tr></table>`;
  return {html,velden,juist:nl(u),tip:op==='+'?'Begin rechts bij de eenheden. Het kleine vakje bovenaan is voor wat je onthoudt.':'Begin rechts bij de eenheden. Kan het niet? Leen dan 10 van de kolom ernaast.'};
}
function cijferLD(def){ L(Object.assign({dom:'G',sub:'bewerkingen'},def)) }
cijferLD({id:'G03.cijferplus',niv:3,naam:'Onder elkaar optellen, kolom voor kolom',verwar:['G03.cijferen'],
  uitleg:'Zet de getallen precies onder elkaar: eenheden onder eenheden. Begin rechts. Is een kolom samen 10 of meer? Schrijf dan alleen het laatste cijfer op en onthoud 1 voor de kolom links ervan.',
  gen(r){ let a,b; do{ a=r.int(120,789); b=r.int(110,689) }while(a+b>=1000||((a%10)+(b%10)<10&&(Math.floor(a/10)%10)+(Math.floor(b/10)%10)<10)); return {a,b} },
  vraag:v=>`Reken uit onder elkaar: <b>${v.a} + ${v.b}</b>`,
  antw:v=>v.a+v.b,
  stappen:v=>onderElkaar(v.a,v.b,'+').velden.map(x=>st(x.uitleg,x.juist)).concat([st(`Uitkomst: ${v.a} + ${v.b} = ${v.a+v.b}`,v.a+v.b)]),
  fouten:v=>{ const zonder=+cijfersVan(v.a).map((x,i)=>(x+cijfersVan(v.b)[i])%10).join(''); return [[zonder,'Je bent vergeten wat je moest onthouden. Schrijf het kleine 1-tje boven de volgende kolom.'],[v.a+v.b+10,'Je hebt een 1-tje te veel onthouden.'],[v.a+v.b-10,'Je bent een 1-tje vergeten bij de tientallen.']] },
  anders:v=>`Splits: ${Math.floor(v.a/100)*100} + ${Math.floor(v.b/100)*100} = ${(Math.floor(v.a/100)+Math.floor(v.b/100))*100}, ${v.a%100} + ${v.b%100} = ${v.a%100+v.b%100}. Samen ${v.a+v.b}.`,
  cijfer:v=>Object.assign(onderElkaar(v.a,v.b,'+'),{vraag:`Reken uit onder elkaar: <b>${v.a} + ${v.b}</b>`})
});
cijferLD({id:'G04.cijfermin',niv:4,naam:'Onder elkaar aftrekken met lenen, kolom voor kolom',verwar:['G1.cijferen','G03.cijferen'],
  uitleg:'Zet de getallen precies onder elkaar en begin rechts. Is het bovenste cijfer kleiner dan het onderste? Leen dan 10 van de kolom links ervan. Daar staat dan 1 minder.',
  gen(r){ let a,b; do{ a=r.int(1200,9800); b=r.int(150,a-100) }while(!String(a).split('').reverse().some((x,i)=>+x<+(String(b).split('').reverse()[i]||0))); return {a,b} },
  vraag:v=>`Reken uit onder elkaar: <b>${nl(v.a)} − ${nl(v.b)}</b>`,
  antw:v=>v.a-v.b,
  stappen:v=>onderElkaar(v.a,v.b,'−').velden.map(x=>st(x.uitleg,x.juist)).concat([st(`Uitkomst: ${nl(v.a)} − ${nl(v.b)} = ${nl(v.a-v.b)}`,v.a-v.b)]),
  fouten:v=>{ const A=String(v.a).split('').reverse(), B=String(v.b).split('').reverse(); const kvg=+A.map((x,i)=>Math.abs(+x-(+B[i]||0))).reverse().join(''); return [[kvg,'Je hebt in een kolom het kleine cijfer van het grote afgehaald. Dat mag niet: het bovenste getal gaat voor. Leen 10 van de kolom ernaast.'],[v.a-v.b+10,'Je bent vergeten dat er na het lenen 1 minder staat in de kolom links.'],[v.a-v.b-10,'Je hebt één keer te veel geleend. Leen alleen als het bovenste cijfer kleiner is.'],[v.a-v.b+100,'Je bent bij de honderdtallen vergeten dat je had geleend.']] },
  anders:v=>`Rijg: ${nl(v.a)} − ${Math.floor(v.b/100)*100} = ${nl(v.a-Math.floor(v.b/100)*100)}, daarna nog − ${v.b%100} = ${nl(v.a-v.b)}.`,
  cijfer:v=>Object.assign(onderElkaar(v.a,v.b,'−'),{vraag:`Reken uit onder elkaar: <b>${nl(v.a)} − ${nl(v.b)}</b>`})
});
cijferLD({id:'G05.cijferkeer',niv:5,naam:'Onder elkaar vermenigvuldigen, regel voor regel',verwar:['G05.keersom','G03.keer'],
  uitleg:'Vermenigvuldig eerst met de eenheden van het onderste getal. Dan met de tientallen: dat is een getal met een nul erachter. Tel de twee regels op.',
  gen(r){ let a,b; do{ a=r.int(23,98); b=r.int(13,89) }while(a%10===0||b%10===0); return {a,b,e:b%10,t:b-b%10} },
  vraag:v=>`Reken uit onder elkaar: <b>${v.a} × ${v.b}</b>`,
  antw:v=>v.a*v.b,
  stappen:v=>[st(`${v.a} × ${v.e} = ${v.a*v.e}`,v.a*v.e),st(`${v.a} × ${v.t} = ${v.a*v.t}`,v.a*v.t),st(`${v.a*v.e} + ${v.a*v.t} = ${v.a*v.b}`,v.a*v.b)],
  fouten:v=>[[v.a*v.e+v.a*(v.t/10),`Bij de tweede regel reken je ${v.a} × ${v.t}, niet ${v.a} × ${v.t/10}. Vergeet de nul niet.`],[v.a*v.e,'Je bent de tweede regel vergeten.'],[(v.a%10)*v.e+(v.a-v.a%10)*v.t,'Je hebt alleen eenheden met eenheden en tientallen met tientallen vermenigvuldigd. Elk deel moet met elk deel.']],
  anders:v=>({tekst:`Splits ${v.b} in ${v.t} en ${v.e}. ${v.a} × ${v.t} = ${v.a*v.t} en ${v.a} × ${v.e} = ${v.a*v.e}. Samen ${v.a*v.b}.`}),
  cijfer:v=>({vraag:`Reken uit onder elkaar: <b>${v.a} × ${v.b}</b>`,juist:nl(v.a*v.b),tip:'Vul de regels van boven naar beneden in. Het grijze stukje zegt wat je uitrekent.',
    html:`<table class="cftab keer"><tr><td class="op"></td><td class="r">${v.a}</td><td></td></tr><tr><td class="op">×</td><td class="r">${v.b}</td><td></td></tr><tr class="uit"><td></td><td class="r">${cvak(0,true)}</td><td class="zacht klein">${v.a} × ${v.e}</td></tr><tr><td></td><td class="r">${cvak(1,true)}</td><td class="zacht klein">${v.a} × ${v.t}</td></tr><tr class="uit"><td class="op">+</td><td class="r">${cvak(2,true)}</td><td class="zacht klein">samen</td></tr></table>`,
    velden:[{juist:v.a*v.e,uitleg:`Eerste regel: ${v.a} × ${v.e} = ${v.a*v.e}.`},{juist:v.a*v.t,uitleg:`Tweede regel: ${v.a} × ${v.t} = ${v.a*v.t}. Let op de nul: het zijn tientallen.`,mis:'nul vergeten'},{juist:v.a*v.b,uitleg:`Tel de regels op: ${v.a*v.e} + ${v.a*v.t} = ${v.a*v.b}.`}]})
});
// staartdeling: per stap het deeltal, hoe vaak past het, het aftrekgetal en de rest
function staartStappen(a,d){
  const c=cijfersVan(a); let i=0, deel=0; while(deel<d) deel=deel*10+c[i++];
  const stappen=[]; for(;;){ const q=Math.floor(deel/d), p=q*d, rest=deel-p; stappen.push({deel,q,p,rest,erbij:null}); if(i>=c.length) break; const nieuw=rest*10+c[i]; stappen[stappen.length-1].erbij=c[i]; i++; deel=nieuw }
  return stappen;
}
function staartCijfer(a,d){
  const s=staartStappen(a,d); const velden=[]; let rijen='';
  s.forEach((x,k)=>{
    let r='';
    if(k===0) r+=`<span>Begin met <b>${x.deel}</b>.</span>`;
    else { r+=`<span>Haal de ${s[k-1].erbij} erbij:</span> ${cvak(velden.length,true)}`; velden.push({juist:x.deel,uitleg:`Achter de rest ${s[k-1].rest} zet je de ${s[k-1].erbij}. Dat wordt ${x.deel}.`}) }
    r+=` <span>Hoe vaak past ${d} in ${k===0?x.deel:'dit getal'}?</span> ${cvak(velden.length,true)}`; velden.push({juist:x.q,uitleg:`${d} past ${x.q} keer in ${x.deel}, want ${x.q} × ${d} = ${x.p}${x.q<9?` en ${x.q+1} × ${d} = ${(x.q+1)*d} is te veel`:''}.${x.q===0?' Past het er niet in? Schrijf dan een 0 in de uitkomst.':''}`,mis:'hoe vaak'});
    r+=` <span>Keer ${d}:</span> ${cvak(velden.length,true)}`; velden.push({juist:x.p,uitleg:`${x.q} × ${d} = ${x.p}.`});
    r+=` <span>Eraf, dan blijft over:</span> ${cvak(velden.length,true)}`; velden.push({juist:x.rest,uitleg:`${x.deel} − ${x.p} = ${x.rest}.`});
    rijen+=`<li>${r}</li>` });
  const q=a/d; rijen+=`<li class="slot"><span>De uitkomst (de cijfers achter elkaar):</span> ${cvak(velden.length,true)}</li>`; velden.push({juist:q,uitleg:`Zet de cijfers van "hoe vaak" achter elkaar: ${s.map(x=>x.q).join(' ')} → ${q}.`});
  return {html:`<div class="cfstaart"><ol>${rijen}</ol></div>`,velden,juist:nl(q),tip:'Werk van boven naar beneden. Elke stap: hoe vaak past het, keer, eraf, volgende cijfer erbij.'};
}
function staartLD(def,maak){
  cijferLD(Object.assign({sub:'bewerkingen',
    gen:maak,
    vraag:v=>`Reken uit met een staartdeling: <b>${nl(v.a)} : ${v.d}</b>`,
    antw:v=>v.a/v.d,
    stappen:v=>staartStappen(v.a,v.d).map(x=>st(`${v.d} past ${x.q} keer in ${x.deel}: ${x.q} × ${v.d} = ${x.p}, over ${x.rest}${x.erbij!=null?`, haal de ${x.erbij} erbij`:''}`,x.q)).concat([st(`Uitkomst: ${nl(v.a)} : ${v.d} = ${nl(v.a/v.d)}`,v.a/v.d)]),
    fouten:v=>{ const q=String(v.a/v.d), f=[[v.a/v.d+1,'Kijk bij elke stap of het aftrekgetal niet te groot of te klein is.'],[v.a/v.d*10,'Je hebt een cijfer te veel in de uitkomst. Begin met het eerste stuk waar de deler in past.']];
      if(/0/.test(q.slice(1))) f.unshift([+q.replace(/0/g,''),'Je bent een 0 in de uitkomst vergeten. Past de deler er niet in na het erbij halen? Dan schrijf je een 0 op.']); return f },
    anders:v=>`Happend delen: ${v.d} × ${Math.floor(v.a/v.d/10)*10} = ${v.d*Math.floor(v.a/v.d/10)*10}. Er blijft ${nl(v.a-v.d*Math.floor(v.a/v.d/10)*10)} over, en dat is nog ${v.a/v.d-Math.floor(v.a/v.d/10)*10} keer ${v.d}.`,
    cijfer:v=>Object.assign(staartCijfer(v.a,v.d),{vraag:`Reken uit met een staartdeling: <b>${nl(v.a)} : ${v.d}</b>`})
  },def));
}
staartLD({id:'G05.staart',niv:5,naam:'Staartdeling stap voor stap',verwar:['G04.deelsom','G03.rest'],
  uitleg:'Bij een staartdeling deel je cijfer voor cijfer. Kijk hoe vaak de deler past, reken uit hoeveel dat is, haal het eraf en haal het volgende cijfer erbij. Past de deler er niet in? Schrijf dan een 0.'},
  r=>{ const d=r.int(3,9); let q; do{ q=r.int(21,199) }while(q*d<100||q*d>999); return {a:q*d,d} });
staartLD({id:'G06.staart',niv:6,naam:'Staartdeling door een getal van twee cijfers',verwar:['G05.staart','G2.delenrest'],
  uitleg:'Delen door een getal van twee cijfers gaat net zo. Schat eerst: hoe vaak past 24 in 98? Ongeveer 100 : 25 = 4 keer. Reken het na: 4 × 24 = 96, dat past.'},
  r=>{ const d=r.int(12,25); let q; do{ q=r.int(12,299) }while(q*d<500||q*d>9999); return {a:q*d,d} });

LDS.slice(NIEUW_G58_LDS).forEach(l=>{ l.sinds=Date.UTC(2026,11,10,20) });

// ===== Extra afleiders: echte denkfouten bij leerdoelen die te weinig misconcepties hadden =====
// Dit bestand wordt als laatste niveaubestand geladen. Per leerdoel komen er foute antwoorden bij die een
// herkenbare denkfout laten zien (met feedback), zodat meerkeuzevragen geen willekeurige opvulgetallen meer nodig hebben.
// De bestaande fouten blijven vooraan staan; deze komen erachter en worden alleen gebruikt als er plek is.
const EXTRA_FOUTEN={
  // ---------- niveau 1 ----------
  'G01.buren':v=>v.t==='na'?[[v.x+2,'Je sloeg een getal over. Direct na is één verder.']]:v.t==='voor'?[[v.x-2,'Je sloeg een getal over. Direct vóór is één terug.']]:v.t==='plus10'?[[v.x+9,'Je telde het begingetal mee. Spring 10: het tiental wordt één hoger.'],[v.x+11,'Je sprong 11. Bij 10 verder blijven de eenheden gelijk.']]:[[v.x-9,'Je telde het begingetal mee. Spring 10 terug: het tiental wordt één lager.'],[v.x-11,'Je sprong 11. Bij 10 terug blijven de eenheden gelijk.']],
  'V01.dubbel':v=>v.dub?[[2*v.x-1,'Tel nog eens: bij dubbel krijgt '+v.k+' precies evenveel erbij.'],[v.x%2?v.x+1:v.x/2,'Dat is de helft. Er komt juist evenveel bij.']]:[[v.x+2,'Dan heeft de ene meer dan de andere. Eerlijk is: allebei evenveel.'],[v.x*4,'Je deed dubbel. Verdelen over twee is de helft.']],
  'M01.geld':v=>{ const s=v.l.reduce((a,b)=>a+b,0); return [[v.l[0]*v.l.length,'Niet alles is evenveel waard. Kijk wat er op elke munt of elk briefje staat.'],[v.l.filter(x=>x>=5).reduce((a,b)=>a+b,0)+v.l.filter(x=>x<5).length,'Een munt van 2 euro is 2 euro, niet 1.'],[s-v.l[0],'Je vergat het grootste bedrag.']] },
  'B01.turven':v=>{ const n=v.d[v.i][1]; return v.t==='hoeveel'?[[Math.floor(n/5)*6+n%5,'De schuine streep is de vijfde streep, geen zesde.'],[Math.floor(n/5)*4+n%5,'De schuine streep telt ook mee: een bosje is 5.']]:[[v.d.length,'Dat is het aantal soorten dieren. Tel hoeveel dieren het zijn.'],[v.d[0][1]+v.d[1][1],'Je vergat een soort dier.'],[Math.max(...v.d.map(x=>x[1])),'Dat is alleen de grootste groep.']] },
  'V01.groepjes':v=>[[v.n,'Dat is één '+v.zak.slice(0,-1)+'. Er zijn er '+v.g+'.'],[(v.g+1)*v.n,'Je telde één groepje te veel.']],
  'M01.lengte':v=>[[v.b,'Dat is de lengte van de '+v.d[1]+'. Je zoekt het verschil.'],[v.a-v.b+1,'Tel alleen de blokjes die over zijn, niet het blokje ervoor.']],
  'B01.picto':v=>v.t==='een'?[[v.w.reduce((a,b)=>a+b,0),'Dat zijn alle kinderen samen. Kijk alleen naar de rij met '+v.f[v.i]+'.'],[Math.max(1,v.w[v.i]-1),'Je bent er één vergeten.']]:[[v.w[v.j],'Dat zijn de kinderen bij '+v.f[v.j]+'. Je zoekt het verschil.'],[v.w[v.i]-v.w[v.j]+1,'Tel alleen de plaatjes die erbij komen.']],
  // ---------- niveau 2 ----------
  'G02.tot100':v=>v.op==='+'?[[v.a+Math.floor(v.b/10)*10,'Je telde alleen de tientallen erbij. Vergeet de eenheden niet.'],[(Math.floor(v.a/10)+Math.floor(v.b/10))*10+(v.a+v.b)%10+100,'Je hebt het tiental dat je onthoudt twee keer geteld.']]:[[(Math.floor(v.a/10)-Math.floor(v.b/10))*10+Math.abs(v.a%10-v.b%10),'Je deed bij de eenheden klein min groot andersom. Dan moet je een tiental lenen.'],[v.a-Math.floor(v.b/10)*10,'Je haalde alleen de tientallen eraf.']],
  'G02.tot1000':v=>[[100*v.h+v.t+v.e,'Een staaf is 10, niet 1.'],[100*v.h+10*v.t,'Je vergat de losse blokjes.'],[10*v.h+v.t+v.e,'Een plak is 100.']],
  'V02.prijs':v=>[[v.p*(v.n+1),'Je rekende er één te veel.'],[2*v.p,'Je deed maar 2 keer. Je koopt er '+v.n+'.']],
  'M02.meten':v=>v.a?[[v.a,'Dat is waar het begint. Tel de centimeters vanaf daar.'],[v.l-1,'Tel de stukjes tussen de streepjes, vanaf het begin.']]:[[v.l-1,'Tel de stukjes tussen de streepjes, vanaf 0.'],[v.l*10,'Dat zijn millimeters. De vraag is in centimeters.']],
  'M02.wisselgeld':v=>[[v.g-v.p-1,'Tel op vanaf de prijs: van € '+v.p+' naar € '+v.g+'.'],[v.g-v.p+1,'Je telde de prijs zelf mee. Begin te tellen na € '+v.p+'.']],
  'B02.tabel':v=>v.t==='dag'?[[v.w[(v.i+4)%5],'Je keek een dag te vroeg.'],[Math.max(...v.w),'Dat is het grootste getal in de tabel, niet die dag.']]:[[v.w[v.i],'Dat is alleen het aantal op één dag.'],[v.w[v.j],'Dat is alleen het aantal op één dag.']],
  'B02.patroon':v=>v.t==='keer'?[[v.a*8,'Dat getal staat al in de rij. Wat komt erna?'],[v.a*24,'Het is steeds keer 2, niet keer 3.']]:[[v.a+3*v.s,'Dat getal staat al in de rij. Wat komt erna?'],[v.a+4*v.s+v.s,'Je deed er twee sprongen bij.']],
  'V02.keerzoveel':v=>[[v.f*v.n+v.n,v.a+' heeft '+v.f+' keer zoveel. Je telde de '+v.n+' van '+v.b+' er nog bij.'],[v.f*(v.n-1),'Je bent één keer '+v.f+' vergeten.']],
  'B02.staaf':v=>[[Math.max(...v.w),'Dat is de hoogste staaf, niet de staaf van '+v.d[v.i]+'.'],[v.w.reduce((a,b)=>a+b,0),'Dat zijn alle kinderen samen.']],
  // ---------- niveau 3 ----------
  'G03.cijferen':v=>v.op==='+'?[[v.a+v.b+10,'Je hebt een 1 onthouden waar dat niet nodig was.'],[v.a-v.b,'Het is een plussom.']]:[[v.a+v.b,'Het is een minsom.'],[v.a-v.b-100,'Je leende bij de honderdtallen terwijl dat niet nodig was.']],
  'G03.keer':v=>[[v.a*Math.floor(v.b/10)+v.a*(v.b%10),'Je deed '+v.a+' × '+Math.floor(v.b/10)+' in plaats van '+v.a+' × '+Math.floor(v.b/10)*10+'. Het is '+v.a+' × '+Math.floor(v.b/10)*10+' + '+v.a+' × '+v.b%10+'.'],[v.a*v.b+v.b,'Je deed er één keer '+v.b+' te veel bij.']],
  'G03.rest':v=>[[v.d-v.rest,'Dat is hoeveel er nog bij moet voor een extra rondje. Je zoekt wat er overblijft.'],[v.n-v.d,'Je haalde '+v.d+' eraf. Verdelen is: hoe vaak past '+v.d+' erin?']],
  'V03.tabel':v=>[[v.p*v.f,'Je deed keer '+v.f+', maar met de prijs van één. De prijs van '+v.a+' is € '+v.a*v.p+'.'],[v.a*v.p*v.f+v.a*v.p,'Je deed er één keer te veel bij.']],
  'V03.recept':v=>[[v.h*(v.f+1),'Je deed het één keer te veel.'],[v.h+v.f,'Je telde '+v.f+' erbij. Alles wordt '+v.f+' keer zoveel.']],
  'M03.omtrek':v=>v.t==='omtrek'?[[2*v.b+v.h,'Je vergat één kant.'],[4*v.b,'Niet alle kanten zijn even lang.']]:[[v.b*v.h+v.b,'Je telde een rij te veel.'],[2*v.b+2*v.h-4,'Je telde alleen de hokjes aan de rand.']],
  'M03.tijdsduur':v=>[[v.d+60,'Je telde een uur te veel.'],[Math.floor(v.d/60)+v.d%60,'Je telde de uren als 1 minuut. Een uur is 60 minuten.']],
  'B03.staaf':v=>v.t==='een'?[[v.w[v.i]*2,'Lees af aan de schaal links. Elke streep is al het aantal kinderen.'],[v.w[(v.i+1)%4],'Dat is een andere staaf.']]:[[v.w[v.i],'Dat is alleen '+(v.d[v.i]==='konijn'?'het ':'de ')+v.d[v.i]+'.'],[v.w[v.j],'Dat is alleen '+(v.d[v.j]==='konijn'?'het ':'de ')+v.d[v.j]+'.']],
  'B03.rooster':v=>[[v.st[v.i]+v.st[v.i-1],'Je telde twee tijden uit de tabel op. Kijk alleen hoe laat de bus vertrekt en hoe laat hij aankomt.'],[v.st[v.i]+10,'Lees de minuten precies af.'],[Math.max(1,v.st[v.i]-5),'Lees de minuten precies af.']],
  'V03.perstuk':v=>[[v.b*v.a*v.p,'Je deed de prijs van '+v.a+' keer '+v.b+'. Reken eerst de prijs van één uit.'],[v.b+v.p,'Je telde op. '+v.b+' stuks is '+v.b+' keer de prijs van één.']],
  'M03.gewicht':v=>[[v.kg*1000,'Je vergat wat je gebruikt hebt.'],[v.kg-v.g/1000,'Je rekende in kilo. De vraag is in gram.'],[v.kg*1000-2*v.g,'Je haalde het twee keer eraf.']],
  'B03.reeks':v=>[[v.s+v.d*v.k-v.d+v.s,'Het eerste getal tel je maar één keer.'],[v.s+(v.k-1)*v.d-v.d,'Je deed één stap te weinig.']],
  // ---------- niveau 4 ----------
  'G04.groot':v=>[[Math.floor(v.x/v.op)*v.op+v.op*10,'Je rondde op de verkeerde plek af.'],[v.x-v.x%(v.op/10),'Je rondde af op een plek te ver naar rechts.']],
  'G04.kommageld':v=>v.op==='+'?[[(v.a+v.b)/1000,'De komma staat verkeerd. Schat: past het bedrag?'],[Math.floor(v.a/100)+Math.floor(v.b/100)+(v.a%100+v.b%100)/1000,'Je schreef de centen achter elkaar. 100 cent is 1 euro.']]:[[(v.a+v.b)/100,'Dat is wat je eerst had.'],[v.b/100,'Dat is wat je uitgeeft.']],
  'V04.schaal':v=>[[v.s*v.cm*100,'Je rekende om naar centimeters. De vraag is in meters.'],[v.s,'Dat is 1 cm. De glijbaan staat '+v.cm+' cm verder.']],
  'V04.verhouding':v=>[[v.p,'Dat kost er één. Je wilt er '+v.m+'.'],[v.m*v.n,'Je deed het aantal keer het aantal. Reken met de prijs van één.']],
  'M04.eenheden':v=>[[v.x*v.f/10,'Eén nul te weinig: 1 '+v.a+' is '+v.f+' '+v.b+'.'],[v.x+v.f,'Je telde op. Je moet keer '+v.f+'.']],
  'M04.opp':v=>[[v.l*v.b*2,'Je deed het dubbel. Het is gewoon lengte × breedte.'],[v.l*v.l,'Je deed lengte × lengte. Het is lengte × breedte.']].filter(x=>x[0]!==v.l*v.b),
  'M04.liter':v=>[[v.l*1000,'Dat zijn de milliliters. Deel nog door wat er in een beker gaat.'],[v.l*1000/v.b*2,'Je rekende met een halve beker.']],
  'B04.lijn':v=>v.s==='een'?[[v.w[(v.i+4)%5],'Je keek bij een ander tijdstip.'],[v.w[v.i]+1,'Lees precies af. Tussen twee strepen zit 2 graden.']]:[[v.w[v.i],'Dat is de temperatuur op één tijdstip.'],[v.w[v.j],'Dat is de temperatuur op één tijdstip.']],
  'B04.tabel':v=>[[v.s[v.i][1],'Dat is één kaartje. Je gaat met '+v.n+' kinderen.'],[v.s[v.i][1]*(v.n+1),'Je telde één kaartje te veel.']],
  'V04.korting':v=>v.k==='helft'?[[v.p*2,'Je deed keer 2. Met de helft korting betaal je minder.'],[v.p/4,'Dat is een kwart. De helft is delen door 2.']]:[[v.p/2,'Dat is de helft. Een kwart korting is minder korting.'],[v.p*5/4,'Je telde het kwart erbij. Korting gaat eraf.']],
  'B04.staaf':v=>v.t==='weekend'?[[v.w[5],'Dat is alleen zaterdag. Tel zondag erbij.'],[v.w.reduce((a,b)=>a+b,0),'Dat is de hele week. Alleen zaterdag en zondag.']]:[[v.w[2]/50,'Dat is het aantal strepen. Elke streep is 50 bezoekers.'],[v.w[1],'Dat is dinsdag.']],
  // ---------- niveau 5 en hoger ----------
  'B1.tabel':v=>v.wat==='verschil'?[[v.w[v.j],'Dat is alleen het bedrag van '+v.m[v.j]+'.']]:[[v.w.reduce((a,b)=>a+b,0)/5,'Dat is het gemiddelde per maand. De vraag is hoeveel samen.'],[Math.max(...v.w)*5,'Niet elke maand is evenveel gespaard. Tel alle bedragen op.']],
  'G2.verdelen':v=>v.c[3]==='op'?[[Math.ceil(v.n/v.g)+1,'Eén extra is niet nodig: met '+Math.ceil(v.n/v.g)+' past iedereen al.'],[rondaf(v.n/v.g,2),'Je kunt geen deel nemen. Rond af op een heel getal, en kijk of dat naar boven of naar beneden moet.']]:[[Math.floor(v.n/v.g)-1,'Er past nog een volle groep in.'],[rondaf(v.n/v.g,2),'Je kunt geen deel nemen. Rond af op een heel getal, en kijk of dat naar boven of naar beneden moet.']],
  'M3.temperatuur':v=>v.t==='verschil'?[[v.b-v.a+1,'Je telde de 0 dubbel.']]:[[2*v.b+v.d,'Je telde de temperatuur overdag erbij. Die gaat er juist af.'],[v.d+1,'Tel nog eens: de eerste '+v.b+' graden brengen je naar 0.']],
  'M4.prijsm2':v=>{ const n=Math.ceil(rondaf(v.l*v.b*1.1/v.pak,6)); return [[rondaf(v.l*v.b*1.1,2),'Dat is het aantal m². Deel nog door de m² per pak.'],[rondaf(n*v.prijs,2),'Dat is de prijs. De vraag is hoeveel pakken.']] },
  'G3.volgorde':v=>({'a+b×c':[[v.a+v.b+v.c,'Er staat ook een keer.'],[v.a*v.c+v.b,'De keer hoort bij '+v.b+' en '+v.c+'.']],'a−b×c':[[v.a-v.b-v.c,'Er staat ook een keer.'],[v.b*v.c-v.a,'Let op de volgorde: '+v.a+' min het product.']],'(a+b)×c':[[v.a+v.b+v.c,'Er staat ook een keer.'],[v.a*v.c+v.b,'Het hele haakje gaat keer '+v.c+'.']],'a+b:c':[[v.a+v.b*v.c,'Er staat delen, geen keer.'],[rondaf(v.a/v.c+v.b,2),'De deling hoort bij '+v.b+' en '+v.c+'.']],'a×b−c×d':[[v.a*(v.b-v.c)*v.d,'Keer gaat vóór min: reken eerst beide producten uit.'],[v.a*v.b-v.c,'Je vergat × '+v.d+'.']]})[v.vorm]||[],
  'G3.negatief':v=>v.type==='verschil'?[[v.hoog-v.laag+1,'Je telde de 0 dubbel.'],[-v.laag,'Dat is alleen het stuk onder nul.']]:[[-v.d,'Je begon bij 0 in plaats van bij '+v.start+' °C.'],[-(v.start+v.d),'Je telde de temperatuur overdag erbij. Hij gaat er juist af.']],
  'M3.oppeenheden':v=>v.naarKlein?[[rondaf(v.g*v.e[2]/10,4),'Bij oppervlakte is elke stap keer 100.'],[rondaf(v.g*v.e[2]*10,4),'Eén nul te veel. Tel de stappen tussen de eenheden.']]:[[rondaf(v.k/v.e[2]*10,4),'Bij oppervlakte is elke stap delen door 100.'],[rondaf(v.k/v.e[2]/10,6),'Eén nul te veel weggestreept. Tel de stappen tussen de eenheden.']],
  'M3.hoeken':v=>{ const tot=v.type==='vierhoek'?360:180, s=v.h.reduce((a,b)=>a+b,0); return v.type==='lijn'?[[v.h[0],'Dat is de gegeven hoek zelf.'],[90-v.h[0]>0?90-v.h[0]:v.h[0]-90,'Op een rechte lijn is het samen 180°, niet 90°.']]:[[s,'Dat zijn de gegeven hoeken samen. Trek dat af van '+tot+'°.'],[tot-v.h[0],'Je trok maar één hoek af.']] },
  'G4.afronden':v=>v.type==='geld'?[[rondaf(v.t/v.n,2),'Dat is in centen. Deel nog door 100 voor euro.']]:[[rondaf(v.a/v.b,2),'Rond af op 1 decimaal, niet op 2.'],[rondaf(v.b/v.a,1),'Je deelde andersom.']],
  'G4.miljoen':v=>v.naarGetal?[[rondaf(v.x*v.e[1]/1000,0),'Er ontbreken drie nullen.']]:[[v.x*1000,'Je deelde niet genoeg. Streep '+Math.log10(v.e[1])+' nullen weg.'],[rondaf(v.x/1000,6),'Je deelde te veel.']],
  'M4.inhoudmaten':v=>v.e[2]===1?[[rondaf((v.naarKlein?v.g:v.k)*10,4),`1 ${v.e[0]} is precies 1 ${v.e[1]}.`]]:v.naarKlein?[[rondaf(v.g*v.e[2]*1000,4),'Je deed een stap te veel.']]:[[rondaf(v.k/v.e[2]/1000,7),'Je deed een stap te veel.']],
  'G5.breukdelen':v=>[[rondaf(v.a+v.n/v.t,2),'Je telde op. Delen door een breuk is: hoe vaak past die erin?'],[rondaf(v.a*v.n/v.t/2,2),'Reken na: past '+breuk(v.t,v.n)+' echt zo vaak in '+nl(v.a)+'?']],
  'V5.tweekortingen':v=>v.wat==='prijs'?[[rondaf(v.p*(100-(100-v.k1)*(100-v.k2)/100)/100,2),'Dat is de korting. De vraag is wat je betaalt.']]:[[100-v.k1-v.k2,'Dat is wat je zou betalen als je de kortingen optelt.'],[rondaf(v.k1*v.k2/100,2),'Je vermenigvuldigde de kortingen. Vermenigvuldig de factoren: '+nl((100-v.k1)/100)+' × '+nl((100-v.k2)/100)+'.']],
  'V5.procentvan':v=>v.wat==='aantal'?[[v.n*v.p1/100,'Dat zijn alle sporters. Neem daar nog '+v.p2+'% van.']]:[[v.p1,'Dat zijn alle sporters. Neem daar nog '+v.p2+'% van.'],[v.p1*v.p2,'Je vergat te delen door 100: '+v.p2+'% van '+v.p1+'% is '+nl(v.p2/100)+' × '+v.p1+'%.']],
  'G6.rekenvolgorde':v=>v.t==='a'?[[v.a+v.b*v.c,'Je vergat het kwadraat.']]:v.t==='b'?[[(v.a+v.b-v.c)**2,'Het kwadraat hoort alleen bij de haakjes. Trek '+v.c+' er daarna af.']]:[[(v.a*v.a-v.b)*v.c,'Je rekende van links naar rechts. Keer gaat vóór min.'],[2*v.a-v.b*v.c,'Kwadrateren is keer zichzelf, niet keer 2.']],
  'V6.wisselkoers':v=>v.naarEur?[[rondaf(v.b-v.k,2),'Omrekenen met een koers is delen of vermenigvuldigen, niet aftrekken.']]:[[rondaf(v.b+v.k,2),'Omrekenen met een koers is delen of vermenigvuldigen, niet optellen.']],
  'G7.wetnotrekenen':v=>v.type==='exp'?[[Math.abs(v.p-v.q),'Bij vermenigvuldigen tel je de exponenten op, je trekt ze niet af.']]:[[rondaf(v.a+v.b,4),'Je telde de getallen op. Vermenigvuldig ze.']],
  'G8.machtregels':v=>v.t==='keer'?[[Math.max(v.a,v.b),'Gebruik beide exponenten: tel ze op.']]:v.t==='deel'?[[v.b-v.a,'Trek de exponent van de noemer af van die van de teller, niet andersom.']]:[[v.b,'Vermenigvuldig de exponenten: '+v.a+' × '+v.b+'.']],
  'V8.groeiperiode':v=>v.t==='jaar'?[[rondaf((1+v.p/100)**12-1,4),'Dat is de groei als decimaal getal. Keer 100 voor procent.'],[rondaf(((1+v.p/100)**11-1)*100,2),'Je rekende met 11 stappen. Een jaar heeft 12 maanden.']]:[[rondaf((1+v.p/100)**(1/12)-1,4),'Dat is de groei als decimaal getal. Keer 100 voor procent.']],
  'X2.webshop':v=>[[rondaf(v.w[0].p+v.w[1].p+9.9,2),'Je rekende twee keer verzendkosten. Die betaal je één keer per bestelling.']],
  'X7.afbetalen':v=>[[rondaf((v.A+v.n*v.T)/v.P*100,1),'Dat is het totaal als percentage van de contante prijs. Trek er 100% vanaf.']],
};
Object.entries(EXTRA_FOUTEN).forEach(([id,extra])=>{ const ld=LD[id]; if(!ld||!ld.fouten) return; const oud=ld.fouten; ld.fouten=v=>{ let e=[]; try{ e=extra(v).filter(x=>Number.isFinite(x[0])) }catch(err){} return oud(v).concat(e) } });

// ===== Rekendidactiek: handelingsniveau, model bij vastlopen, automatiseren met tempo =====
// Handelingsmodel (drieslag): concreet (plaatje van echte dingen: rekenrek, geld, klok) → model (strook, getallenlijn,
// verhoudingstabel, schema) → formeel (kale som of tekst). Bij vastlopen zakt de leerling eerst een stap terug naar
// het model, voordat de volledige uitwerking komt.
//
// Het handelingsniveau wordt per leerdoel afgeleid (zie handelingsniveau()); HANDELING legt het vast waar de afleiding
// niet klopt. Een rekencoördinator kan deze lijst aanvullen zonder de leerdoelen zelf te veranderen.
const HANDELING = {
  'G01.tellen':'concreet','G01.splitsen':'concreet','G01.dubbel':'concreet','V01.dubbel':'concreet','V01.eerlijk':'concreet','V01.groepjes':'concreet',
  'M01.klok':'concreet','M01.geld':'concreet','M01.lengte':'concreet'
};
const HANDELING_NAAM = {concreet:'Concreet',model:'Model',formeel:'Formeel'};
// Automatiseren: deze leerdoelen moeten op den duur snel én goed gaan. Tempo wordt los van de beheersing bijgehouden.
const AUTOMATISEREN = ['G01.plusmin','G01.splitsen','G01.dubbel','G02.tafels','V02.keerverdelen','G02.tot100'];
function heeftModel(ld){
  if(ld.tabel) return true;
  if(!ld.anders) return false;
  try{ const a=ld.anders(ld.gen(RNG(7))); return !!(a&&a.svg) }catch(e){ return false }
}
function handelingsniveau(ld){
  if(HANDELING[ld.id]) return HANDELING[ld.id];
  if(ld.niv<=3&&ld.fig&&['getalbegrip','tijd','vtabel','eenheden'].includes(ld.sub)) return 'concreet';
  if(heeftModel(ld)) return 'model';
  return 'formeel';
}
function didactiekLabels(){
  LDS.forEach(ld=>{ ld.handeling=handelingsniveau(ld); if(AUTOMATISEREN.includes(ld.id)) ld.auto=true });
}
// Stap terug naar het model: na een fout op trede 3 (zelf doen) staat bij de volgende opgave van dit leerdoel het model
// er meteen bij. Alleen bij oefenen, niet in toetsen.
function modelSteun(it){
  try{
    if(!SES||SES.soort!=='oefen'||it.trede!==3||it.bron==='spiegel') return '';
    const x=ldS(it.ld); if(!(x.frij>=1)) return '';
    const m=modelHtml(it)||vormModel(it); if(!m) return '';
    return `<div class="uitlegblok modelsteun"><span class="eyebrow">Vorige keer ging het mis · gebruik het model</span>${m}</div>`;
  }catch(e){ return '' }
}
// ----- docent: tempo bij automatiseren, handelingsniveau van de lastigste leerdoelen, opdrachten -----
function docentExtraHtml(){
  const auto=LDS.filter(l=>l.auto&&ldS(l.id).tempo);
  const tempo=auto.length?`<p class="klein"><b>Automatiseren (tempo bij goede antwoorden):</b> ${auto.map(l=>{ const x=ldS(l.id); return `${esc(l.naam)} ${nl(x.tempo,1)} s${x.tempo<=AUTO_SEC?' ✓ geautomatiseerd':''}` }).join(' · ')}</p>`:'';
  const zwak=LDS.filter(l=>l.niv===S.niv&&ldS(l.id).n>0&&ldS(l.id).b<50);
  const per={}; zwak.forEach(l=>{ per[l.handeling]=(per[l.handeling]||0)+1 });
  const hand=zwak.length?`<p class="klein"><b>Lastige leerdoelen op dit niveau naar handelingsniveau:</b> ${Object.entries(per).map(([k,v])=>`${HANDELING_NAAM[k]||k} ${v}`).join(' · ')}. ${per.formeel>=2?'Tip: laat bij deze onderdelen eerst een model tekenen (strook, getallenlijn, verhoudingstabel).':''}</p>`:'';
  const op=Object.entries(S.opdr||{}); const opd=op.length?`<p class="klein"><b>Opdrachten:</b> ${op.map(([k,v])=>`${v.g} van ${v.n} goed (${datumKort(v.u)})`).join(' · ')}</p>`:'';
  const vast=S.vast&&Object.keys(S.vast).length?`<p class="klein"><b>Vastgelopen op:</b> ${Object.entries(S.vast).map(([n,t])=>`Niveau ${n} (${datumKort(t)})`).join(', ')}</p>`:'';
  const hulp=(S.tafelkaart||S.rustig||S.leessteun||S.rekensteun)?`<p class="klein"><b>Hulpmiddelen aan:</b> ${[S.leessteun?'dyslexiemodus':'',S.rekensteun?'dyscalculiemodus':'',S.tafelkaart?'tafelkaart':'',S.rustig?'rustige modus':'',extraTijd()?'50% extra tijd bij toetsen':''].filter(x=>x).join(', ')}</p>`:'';
  return tempo+hand+opd+vast+hulp;
}
didactiekLabels();
// ----- hulpmiddel tafelkaart (Protocol ERWD): aan te zetten bij Account, vooral voor leerlingen met dyscalculie -----
// Alleen bij oefenen en op niveaus zonder rekenmachine; in toetsen niet. Gebruik wordt bij de opgave bewaard.
function tafelkaartKnop(it){
  if(!(S.tafelkaart||rekenSteun())||it.rm||!SES||SES.soort!=='oefen') return '';
  if(rekenSteun()) return `<button class="rmknop" onclick="toonHulpkaart('tafel')" title="Tafelkaart, honderdveld en plaatswaarde">📋 Hulpkaart</button>`;
  return `<button class="rmknop" onclick="toonTafelkaart()" title="Tafelkaart">✖️ Tafelkaart</button>`;
}
function toonTafelkaart(){
  const el=$('#rekenmachine'); if(!el) return; if(!el.hidden&&el.dataset.soort==='tk'){ el.hidden=true; return }
  if(Q&&Q.it) Q.it.tkGebruikt=true;
  const r=[...Array(10)].map((_,i)=>`<tr><th>${i+1}</th>${[...Array(10)].map((_,j)=>`<td>${(i+1)*(j+1)}</td>`).join('')}</tr>`).join('');
  el.dataset.soort='tk'; el.hidden=false;
  el.innerHTML=`<div class="kaart tafelkaart"><div class="mkop"><b>Tafelkaart</b><button class="mdicht" onclick="$('#rekenmachine').hidden=true" aria-label="Sluiten">✕</button></div><div class="tabelwrap"><table><thead><tr><th>×</th>${[...Array(10)].map((_,j)=>`<th>${j+1}</th>`).join('')}</tr></thead><tbody>${r}</tbody></table></div></div>`;
}
function zetTafelkaart(aan){ S.tafelkaart=aan; bewaar(); melding(aan?'De tafelkaart staat aan bij het oefenen.':'De tafelkaart staat uit.'); if(scherm==='account') go('account') }

// ===== Dyslexiemodus en dyscalculiemodus =====
// Twee neutrale schakelaars per kind: S.leessteun (dyslexiemodus) en S.rekensteun (dyscalculiemodus).
// De ouder zet ze aan in het portaal op op-niveau.nl (dan komen ze mee bij koppelen en opslaan), of het kind zet ze
// aan bij Account. We bewaren alleen aan of uit: geen reden, geen verklaring. Ieder kind mag ze gebruiken.
// We gebruiken alleen hulpmiddelen uit de landelijke richtlijnen voor scholen (Rijksoverheid, Protocol ERWD):
// voorlezen, meer ruimte in de tekst, extra tijd zonder klok, spelling niet meetellen buiten spelling, minder typen;
// bij rekenen ook hulpkaarten (tafelkaart, honderdveld, plaatswaarde), stap voor stap en kortere rondes.
// Bewust NIET: een speciaal dyslexielettertype (onderzoek: helpt niet) en een leesliniaal (geen bewijs).
// Dit bestand is in Rekenen en Taal hetzelfde; alleen HULP_VAK verschilt per app.
const HULP_VAK = 'rekenen';
const leesSteun = () => !!(typeof S !== 'undefined' && S && S.leessteun);
const rekenSteun = () => !!(typeof S !== 'undefined' && S && S.rekensteun);
const extraTijd = () => !!(typeof S !== 'undefined' && S && (S.rustig || S.leessteun || S.rekensteun));
// Per vak alleen wat in dat vak echt gebeurt (zo staat het ook in het ouderportaal).
const HULP_LEES = {
  rekenen: ['De vraag en de antwoorden worden vanzelf voorgelezen.', 'Meer ruimte tussen letters, woorden en regels.', '50% extra tijd bij toetsen. De klok staat standaard uit.', 'Een rustig scherm zonder bewegende plaatjes.'],
  taal: ['De vraag en de antwoorden worden vanzelf voorgelezen.', 'Meer ruimte tussen letters, woorden en regels.', '50% extra tijd bij toetsen. De klok staat standaard uit.', 'Bij Lezen en Woordenschat telt een kleine spelfout niet mee. Bij Spelling wel.', 'Een rustig scherm zonder bewegende plaatjes.'],
};
const HULP_TEKST = {
  leessteun: { naam: 'Dyslexiemodus', sub: 'extra leessteun', punten: HULP_LEES[HULP_VAK] || HULP_LEES.taal },
  rekensteun: { naam: 'Dyscalculiemodus', sub: 'extra rekensteun', alleen: 'rekenen', punten: [
    '50% extra tijd bij toetsen. De klok staat standaard uit.',
    'Hulpkaarten die je altijd kunt openen: tafelkaart, honderdveld en plaatswaarde.',
    'Getallen krijgen een kleur per plaats: eenheden, tientallen, honderdtallen, duizendtallen.',
    'Vaker eerst een voorbeeld, daarna de som in stapjes.',
    'Kortere rondes en vaker herhalen.'] },
};
function hulpstandToepassen() {
  if (typeof document === 'undefined' || !document.body) return;
  document.body.classList.toggle('leessteun', leesSteun());
  document.body.classList.toggle('rekensteun', rekenSteun());
  document.body.classList.toggle('rustig', !!(S && S.rustig) || leesSteun() || rekenSteun());
}
function zetSteun(veld, aan) {
  if (!S || !HULP_TEKST[veld]) return;
  S[veld] = !!aan; bewaar(); hulpstandToepassen();
  melding(HULP_TEKST[veld].naam + (aan ? ' staat aan.' : ' staat uit.'));
  if (typeof scherm !== 'undefined' && scherm === 'account') go('account');
}
// Stand uit het ouderportaal. Alleen overnemen als de ouder iets veranderde: zet het kind zelf iets om,
// dan blijft dat staan tot de ouder het in het portaal weer wijzigt.
function steunVanServer(st) {
  if (!S || !st || typeof st !== 'object') return;
  const was = S.steunSrv || {}; let anders = false;
  for (const [k, veld] of [['lezen', 'leessteun'], ['rekenen', 'rekensteun']]) {
    if (typeof st[k] === 'boolean' && st[k] !== was[k]) { if (!!S[veld] !== st[k]) anders = true; S[veld] = st[k]; }
  }
  S.steunSrv = { lezen: !!st.lezen, rekenen: !!st.rekenen };
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  if (anders) hulpstandToepassen();
}
function steunKaart() {
  const blok = veld => { const t = HULP_TEKST[veld], aan = !!S[veld];
    return `<div class="steunblok"><label class="steunvink"><input type="checkbox" ${aan ? 'checked' : ''} onchange="zetSteun('${veld}',this.checked)"> <b>${t.naam}</b> <span class="zacht">(${t.sub})</span></label>
     <ul class="klein">${t.punten.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`; };
  return `<div class="kaart steunkaart"><h2 style="margin-top:0">Extra steun</h2>
   ${Object.keys(HULP_TEKST).filter(v => !HULP_TEKST[v].alleen || HULP_TEKST[v].alleen === HULP_VAK).map(blok).join('')}
   <p class="klein zacht">Deze hulpmiddelen komen uit de landelijke richtlijnen voor scholen. Je hebt geen verklaring nodig. We bewaren alleen of het aan is.${S.gezin ? ' Je ouder kan het ook aanzetten op op-niveau.nl.' : ''}</p></div>`;
}

// ---------- dyslexiemodus: vanzelf voorlezen ----------
// Na het tonen van een opgave lezen we die vanzelf voor (de knop Lees voor blijft om opnieuw te luisteren of te stoppen).
function steunNaRender() {
  if (leesSteun() && typeof voorlezen === 'function') setTimeout(() => { try { if (!bezigMetVoorlezen() && document.querySelector('#qbody')) voorlezen(); } catch (e) {} }, 350);
  if (rekenSteun() && HULP_VAK === 'rekenen') try { plaatswaardeKleuren(document.querySelector('#qbody')); } catch (e) {}
}

// ---------- dyscalculiemodus: kleur per plaatswaarde ----------
// Hele getallen van 10 tot en met 9.999 krijgen per cijfer een vaste kleur (E, T, H, D). Kommagetallen en
// getallen in invulvakken, figuren en formules blijven zoals ze zijn. De tekst zelf verandert niet (voorlezen klopt).
const PW_RE = /(^|[^\d.,])(\d\.\d{3}|\d{2,4})(?![\d]|[.,]\d)/g;
function plaatswaardeKleuren(root) {
  if (!root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n =>
    n.parentElement && !n.parentElement.closest('svg,input,textarea,select,button,.pw,.formule,.katex,code') && /\d{2}/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const lijst = []; while (w.nextNode()) lijst.push(w.currentNode);
  for (const n of lijst) {
    const t = n.nodeValue; if (!PW_RE.test(t)) continue; PW_RE.lastIndex = 0;
    const f = document.createDocumentFragment(); let i = 0, m;
    while ((m = PW_RE.exec(t))) {
      const start = m.index + m[1].length, getal = m[2], cijfers = getal.replace('.', '');
      if (+cijfers > 9999) continue;
      f.append(t.slice(i, start));
      const s = document.createElement('span'); s.className = 'pw';
      let pos = cijfers.length;
      for (const c of getal) { if (c === '.') { s.append('.'); continue; } pos--; const d = document.createElement('span'); d.className = 'pw' + pos; d.textContent = c; s.append(d); }
      f.append(s); i = start + getal.length;
    }
    if (!i) continue;
    f.append(t.slice(i)); n.replaceWith(f);
  }
}

// ---------- dyscalculiemodus: hulpkaarten ----------
function toonHulpkaart(soort) {
  const el = $('#rekenmachine'); if (!el) return;
  if (!el.hidden && el.dataset.kaart === soort) { el.hidden = true; return; }
  el.hidden = false; el.dataset.kaart = soort; el.dataset.soort = 'hk';
  if (typeof Q !== 'undefined' && Q && Q.it) Q.it.tkGebruikt = true;
  const tabs = rekenSteun() ? `<div class="hktabs">${[['tafel', 'Tafels'], ['honderd', 'Honderdveld'], ['plaats', 'Plaatswaarde']].map(([k, t]) => `<button class="knop klein ${k === soort ? '' : 'zacht'}" onclick="toonHulpkaart('${k}')">${t}</button>`).join('')}</div>` : '';
  let inhoud = '';
  if (soort === 'honderd') inhoud = `<div class="tabelwrap"><table class="honderdveld"><tbody>${[...Array(10)].map((_, r) => `<tr>${[...Array(10)].map((_, k) => { const g = r * 10 + k + 1; return `<td class="${g % 10 === 0 ? 'tien' : ''}">${g}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  else if (soort === 'plaats') inhoud = `<table class="plaatskaart"><thead><tr><th class="pw3">D</th><th class="pw2">H</th><th class="pw1">T</th><th class="pw0">E</th></tr></thead><tbody>
     <tr><td class="pw3">duizendtallen</td><td class="pw2">honderdtallen</td><td class="pw1">tientallen</td><td class="pw0">eenheden</td></tr>
     <tr><td class="pw3">1000</td><td class="pw2">100</td><td class="pw1">10</td><td class="pw0">1</td></tr>
     <tr><td class="pw3">3</td><td class="pw2">4</td><td class="pw1">0</td><td class="pw0">7</td></tr></tbody></table>
     <p class="klein">Voorbeeld: <span class="pw"><span class="pw3">3</span>.<span class="pw2">4</span><span class="pw1">0</span><span class="pw0">7</span></span> = 3 duizendtallen, 4 honderdtallen, 0 tientallen en 7 eenheden.</p>`;
  else inhoud = `<div class="tabelwrap"><table><thead><tr><th>×</th>${[...Array(10)].map((_, j) => `<th>${j + 1}</th>`).join('')}</tr></thead><tbody>${[...Array(10)].map((_, i) => `<tr><th>${i + 1}</th>${[...Array(10)].map((_, j) => `<td>${(i + 1) * (j + 1)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  el.innerHTML = `<div class="kaart tafelkaart"><div class="mkop"><b>${rekenSteun() ? 'Hulpkaart' : 'Tafelkaart'}</b><button class="mdicht" onclick="$('#rekenmachine').hidden=true" aria-label="Sluiten">✕</button></div>${tabs}${inhoud}</div>`;
}

// ===== Opdracht van de docent: een leerdoel, domein of niveau klaarzetten voor de klas, met einddatum =====
// De opdracht komt via de klasinstelling van de server mee (S.klasinst.opdracht). De leerling ziet hem bovenaan
// het dashboard tot en met de einddatum; de voortgang staat in S.opdr (zichtbaar in het leerlingdetail van de docent).
function opdrachtNu(){
  const o=S&&S.klasinst&&S.klasinst.opdracht; if(!o||!o.niv) return null;
  if(o.tot&&vandaag()>o.tot) return null;
  if(o.ld&&!LD[o.ld]) return null;
  return o;
}
const opdrachtSleutel = o => String(o.gemaakt||o.titel);
function opdrachtVoortgang(o){ return (S.opdr||{})[opdrachtSleutel(o)]||{n:0,g:0} }
function opdrachtKaart(){
  const o=opdrachtNu(); if(!o) return '';
  const v=opdrachtVoortgang(o); const klaar=v.n>=o.n;
  return `<div class="kaart opdracht"><span class="eyebrow" style="color:var(--knop)">Opdracht van je docent${o.tot?' · tot en met '+new Date(o.tot+'T12:00').toLocaleDateString('nl-NL',{weekday:'long',day:'numeric',month:'long'}):''}</span>
    <h3 style="margin:6px 0">${esc(o.titel)}</h3><p class="zacht klein">${klaar?`Klaar: ${v.g} van de ${v.n} goed.`:`${Math.min(v.n,o.n)} van de ${o.n} opgaven gemaakt.`}</p>
    <button class="knop ${klaar?'zacht':''}" onclick="startOpdracht()">${klaar?'Nog een keer oefenen':v.n?'Verder met de opdracht':'Start de opdracht'}</button></div>`;
}
function startOpdracht(){
  const o=opdrachtNu(); if(!o) return go('home');
  const modus=o.ld?'ld':o.dom?'domein':'slim';
  startOefen({modus,niv:o.niv,dom:o.dom,ld:o.ld,opdracht:opdrachtSleutel(o),n:o.n});
}
// na elke oefensessie: telt de sessie mee voor de opdracht?
function opdrachtBijwerken(){
  if(!SES||!SES.ctx||!SES.ctx.opdracht) return;
  const k=SES.ctx.opdracht; const oud=(S.opdr||{})[k]||{n:0,g:0};
  S.opdr=Object.assign({},S.opdr||{},{[k]:{n:oud.n+SES.res.length,g:oud.g+SES.res.filter(x=>x).length,u:Date.now()}});
  bewaar();
}

// ===== Schermen voor de leerling =====
// Foto's: Unsplash (gratis te gebruiken onder de Unsplash-licentie)
const FOTO={start:'1509062522246-3755977927d7',G:'1635070041078-e363dbe005cb',V:'1554224155-6726b3ff858f',M:'1503387762-592deb58ef4e',B:'1551288049-bebda4e38f71',
  toets:'1606326608606-aa0b62935f2b',instap:'1522202176988-66273c2fd55f',fouten:'1456513080510-7bf3a84b82f8',niveaus:'1519389950473-47ba0277781c'};
// Paginakoppen zijn laag (210–260 px): dan vragen we ook een lage foto op, dat scheelt ongeveer de helft aan downloaden.
// in een schoolpilot geen foto's van buiten (Unsplash): dan gaat er niets naar andere partijen
// foto niet breder laden dan het scherm (een Chromebook van 1366 px hoeft geen foto van 1800 px)
const fotoMaat=w=>{ try{ return Math.max(600,Math.min(w,Math.ceil((innerWidth||w)*(devicePixelRatio||1)/200)*200)) }catch(e){ return w } };
const foto=(k,w=1400,h=w===1400?560:0)=>FOTO[k]&&!SCHOOL&&!(S&&S.pilot)?`background-image:url('https://images.unsplash.com/photo-${FOTO[k]}?w=${fotoMaat(w)}${h?'&h='+Math.round(h*fotoMaat(w)/w):''}&q=60&auto=format&fit=crop')`:'';
const VOET=()=>`<footer class="voettekst"><div class="in"><img class="voetmerk" src="huisstijl/logo/woordmerk-algemeen-licht.svg" alt="Op Niveau" width="150" height="44"><span>© 2026 Op Niveau${typeof schoolthema==='function'&&schoolthema()?' · Logo: '+schoolthema().naam:''}${typeof STEM!=='undefined'&&STEM.actief?' · Voorleesstem: ElevenLabs':''}</span><nav class="voetlinks" aria-label="Voettekst"><a href="https://op-niveau.nl/prijzen.html">Prijzen</a><a href="https://op-niveau.nl/contact.html">Contact</a><a href="https://op-niveau.nl/privacy.html">Privacy</a><a href="https://op-niveau.nl/voorwaarden.html">Voorwaarden</a></nav>${voetSociaal()}</div></footer>`;
// socialemediaknoppen (src/sociaal.js), niet in de schoolomgeving: daar alleen de app zelf
const voetSociaal=()=>(SCHOOL||(S&&S.pilot)||(typeof schoolthema==='function'&&schoolthema()))?'':sociaalKnoppen();

let scherm='welkom', param={};
function go(naam,p={}){
  if(typeof gezinBlok==='function') naam=gezinBlok(naam);   // ouderabonnement verlopen: alleen het pauzescherm
  if(typeof schilEerst==='function') naam=schilEerst(naam);   // schoolomgeving: eerst het startscherm met alle vakken (schil.js)
  if(typeof metingEerst==='function') naam=metingEerst(naam);   // schoolpilot: eerst de startmeting of de eindmeting (meting.js)
  if(naam!=='quiz') oefenActief=false;
  try{ if(typeof stopVoorlezen==='function') stopVoorlezen() }catch(e){}
  scherm=naam; param=p; document.body.dataset.scherm=naam;
  try{ pasSchoolthemaToe() }catch(e){}   // eigen huisstijl in de schoolomgeving (schoolthema.js)
  { const n=(naam==='quiz'&&typeof Q!=='undefined'&&Q&&Q.it)?Q.it.niv:(S&&S.niv)||0; document.body.dataset.fase=!n?'':n<=2?'jong':n<=4?'midden':n<=6?'po':'vo' }   // vormgeving past zich aan het niveau aan
  const f=SCHERMEN[naam]||SCHERMEN.home; $('#app').innerHTML=f(p); menu(); profiel(); window.scrollTo(0,0);
  if(naam==='quiz') naRender();
  try{ toegankelijk($('#app')) }catch(e){}
  try{ geschiedenis(naam,p) }catch(e){}   // terugknop van de browser (terug.js)
  if(typeof opnKnop==='function') opnKnop(naam, naam==='welkom'&&!(typeof SCHOOL!=='undefined'&&SCHOOL));   // winkel-app (opnapp.js)
}
// Toegankelijkheid na elke render: figuren krijgen een tekstalternatief (de teksten en getallen uit de figuur),
// feedback wordt voorgelezen door schermlezers (aria-live), invoervakken en icoonknoppen krijgen een naam.
function figuurLabel(svg){
  if(svg.getAttribute('aria-label')||svg.getAttribute('aria-hidden')==='true') return;
  const t=[...svg.querySelectorAll('text')].map(x=>x.textContent.trim()).filter(Boolean);
  svg.setAttribute('role','img'); svg.setAttribute('aria-label',t.length?'Figuur met de teksten: '+t.slice(0,30).join(', '):'Figuur bij de opgave');
}
function toegankelijk(root){
  if(!root) return;
  $$('.figuur svg, .model svg',root).forEach(figuurLabel);
  const fb=$('#qfb',root); if(fb){ fb.setAttribute('aria-live','polite'); fb.setAttribute('role','status') }
  $$('input:not([aria-label]):not([id^="r"]), select:not([aria-label]), textarea:not([aria-label])',root).forEach(x=>{ if(!x.labels||!x.labels.length) x.setAttribute('aria-label',x.id==='antw'?'Jouw antwoord':x.id==='eenh'?'Eenheid':x.placeholder||'Invulvak') });
  $$('button',root).forEach(b=>{ if(!b.getAttribute('aria-label')&&b.title&&!/[A-Za-z]{3}/.test(b.textContent)) b.setAttribute('aria-label',b.title) });
}
// menu voor bezoekers die niet ingelogd zijn: hetzelfde als op op-niveau.nl
const OPEN_MENU=()=>`<a href="https://op-niveau.nl/#apps">De apps</a><a href="#zo-werkt-het" onclick="vpNaar('zo-werkt-het');return false">Zo werkt het</a><a href="https://op-niveau.nl/prijzen.html">Prijzen</a><a href="https://op-niveau.nl/#scholen">Voor scholen</a>`;
function menu(){
  const m=$('#menu'); if(!m) return;
  const om=$('#opmenu'); if(om) om.innerHTML=(!S||!S.naam)&&!SCHOOL?OPEN_MENU():'';
  if(!S||!S.naam){ m.innerHTML=''; return }
  if(!S.niv){ m.innerHTML=''; return }
  const items=(typeof schilActief==='function'&&schilActief()?[['schil','Alle vakken']]:[]).concat([['home','Dashboard'],['niveaus','Niveaus'],['planning','Planning'],['fouten','Foutenbank'],['oefentoets','Oefentoets'],['ouders','Ouders'],['account','Account']]);
  if(DEV) items.push(['dev','🛠 Ontwikkelaar']);
  m.innerHTML=items.map(([k,t])=>`<button class="${scherm===k||(k==='home'&&scherm==='domein')?'aan':''}" onclick="go('${k}')">${t}</button>`).join('')+
    `<button onclick="go('docentLogin')" style="margin-left:auto">Docent</button>`;
}
function profiel(){
  const p=$('#profiel'); if(!p) return;
  if(!S||!S.naam){ p.innerHTML=SCHOOL?(/^docent/.test(scherm)?'':`<button class="knop zacht klein" onclick="go('docentLogin')">Ik ben leerkracht</button>`):
    (['docentLogin','pilotWelkom','gezinKoppel'].includes(scherm)?'':`<a class="vpnavlink" href="https://op-niveau.nl/account.html">Inloggen</a><a class="knop klein vpinlogknop" href="https://op-niveau.nl/account.html?aanmelden=1">Aanmelden</a>`); return }
  p.innerHTML=`<span id="syncStatus">${syncLabel()}</span><button class="profiel" onclick="go('account')"><span class="avatar">${esc(S.naam.trim()[0]||'?').toUpperCase()}</span><span>${esc(S.naam.split(' ')[0])}${S.niv?' · Niveau '+S.niv:''}</span></button>`;
}
function melding(t,ms=3500){ const d=document.createElement('div'); d.className='melding'; d.innerHTML=t; document.body.appendChild(d); setTimeout(()=>d.remove(),ms) }
const balk=(b,k)=>`<div class="balk"><i style="width:${Math.max(0,Math.min(100,b))}%;${k?`background:${k}`:''}"></i></div>`;

// ---------- account ----------
function klasSelect(id,gekozen=''){ const opt=k=>`<option ${k===gekozen?'selected':''}>${esc(k)}</option>`;
  return `<select id="${id}"><option value="" disabled ${gekozen?'':'selected'}>Kies…</option><optgroup label="Basisschool">${GROEPEN.map(opt).join('')}</optgroup>${SCHOOLTYPEN.map(t=>`<optgroup label="${t.id}">${KLASSEN.filter(k=>k.endsWith(' '+t.id)).map(opt).join('')}</optgroup>`).join('')}</select>` }
async function nieuwAccount(){
  const naam=$('#wNaam').value.trim().replace(/\s+/g,' '), klas=$('#wKlas').value;
  if(!KLASSEN.includes(klas)){ melding('Kies je groep of klas.'); return }
  if(naam.length<3||!naam.includes(' ')){ melding('Vul je voor- én achternaam in.'); return }
  const inschrijfcode=($('#wCode')&&$('#wCode').value||'').trim();
  if(serverModus()&&inschrijfcode.length<6){ melding('Vul de inschrijfcode in. Die krijg je van je leerkracht of via Contact onderaan de pagina.'); return }
  const btn=$('#wMaak'); btn.disabled=true; btn.textContent='Bezig…';
  S=nieuweStaat(); S.naam=naam; S.klas=klas;
  if(serverModus()){
    try{ const j=await api('nieuw2',{naam,klas,inschrijfcode}); S.id=j.id; S.code=j.code; S.klasinst=j.klasinst; bewaar(false); go('code'); return }
    catch(e){ btn.disabled=false; btn.textContent='Account maken'; melding('Account maken lukte niet: '+esc(e.message)+'. Controleer je internet.'); S=null; return }
  }
  S.id='LOKAAL-'+Math.random().toString(36).slice(2,6).toUpperCase(); bewaar(false); go('instapIntro');
}
async function herstelAccount(){
  const id=$('#hId').value.trim().toUpperCase(), code=$('#hCode').value.trim();
  if(!id||code.length!==6){ melding('Vul je leerling-ID en je herstelcode van 6 cijfers in.'); return }
  try{ const j=await api('herstel2',{id,code}); S=Object.assign(nieuweStaat(),migreer(j.staat)); S.id=id; S.code=code; S.klasinst=j.klasinst; bewaar(false); melding('Welkom terug, '+esc(S.naam.split(' ')[0])+'!'); go(S.niv?'home':'instapIntro') }
  catch(e){ melding(esc(e.message)) }
}
function kiesKlas(){ const k=$('#kKlas').value; if(!KLASSEN.includes(k)){ melding('Kies je groep of klas.'); return } S.klas=k; S.klasU=Date.now(); bewaar(); go(S.niv?'home':'instapIntro') }
function uitloggen(){ if(!confirm(S&&S.gezin?'Weet je zeker dat je dit apparaat wilt ontkoppelen? Je voortgang blijft bewaard; met een nieuwe koppelcode van je ouder ga je verder.':S&&S.pilot?'Weet je zeker dat je wilt uitloggen? Met de code op je kaartje log je later weer in.':'Weet je zeker dat je wilt uitloggen? Schrijf eerst je leerling-ID en herstelcode op.')) return; sync().finally(()=>{ try{localStorage.removeItem(KEY);localStorage.removeItem(KEY+'-reserve');localStorage.removeItem(OUTBOX);localStorage.removeItem(SYNC_KEY)}catch(e){} S=null; go('welkom') }) }

// ---------- schoolpilot: inloggen met de code van het kaartje ----------
async function pilotStart(){
  const code=$('#pCode').value.trim(), naam=$('#pNaam').value.trim().replace(/\s+/g,' ').slice(0,30);
  const demo=code.replace(/\s+/g,'').match(/^demo([3-8])?$/i);
  if(!demo){ const p=pilotVan(code);
    if(!p||code.replace(/[^A-Za-z0-9]/g,'').length<10){ melding('Deze code klopt niet. Kijk goed naar je kaartje.'); return }
    if(!p.url){ melding('De pilot van '+esc(p.school)+' is nog niet gestart.'); return } }
  if(naam.length<2){ melding('Vul je voornaam in.'); return }
  if(!$('#pToe').checked){ melding('Zet eerst het vinkje. Je ouder of verzorger moet weten dat je meedoet.'); return }
  if(demo){ S=nieuweStaat(); Object.assign(S,{id:'DEMO-'+Math.random().toString(36).slice(2,6).toUpperCase(),code:'DEMO',naam,klas:'groep '+(demo[1]||5),demo:true,demoTot:Date.now()+36e5,pilot:'DEMO',pilotSchool:'Demo',toestemming:Date.now()});
    bewaar(false); melding('Demo: er gaat niets naar de server.',5000); go('instapIntro'); return }
  const p=pilotVan(code), btn=$('#pStart'); btn.disabled=true; btn.textContent='Bezig…';
  try{ const j=await api('activeer',{code},p.url);
    S=j.staat?Object.assign(nieuweStaat(),migreer(j.staat)):nieuweStaat();
    Object.assign(S,{id:j.id,code:j.code,klas:j.klas,naam,srv:p.url,pilot:p.prefix,pilotNr:j.nr,pilotSchool:(j.pilot&&j.pilot.school)||p.school,pilotEind:(j.pilot&&j.pilot.eind)||j.eind||'',toestemming:Date.now(),klasinst:j.klasinst});
    try{ localStorage.removeItem(SYNC_KEY) }catch(e){} bewaar(false);
    melding((j.staat?'Welkom terug, ':'Welkom, ')+esc(naam)+'!'); go(S.niv?'home':'instapIntro');
  }catch(e){ btn.disabled=false; btn.textContent='Start'; melding(esc(e.message)) }
}
const pilotSchool=()=>(S&&S.pilotSchool)||(SCHOOL&&PILOTS[SCHOOL].school)||'je school';

const SCHERMEN = {
pilotWelkom(){
  const t=schoolthema();
  return `<section class="foto held pilotheld"><div class="in"><div>
    <span class="eyebrow">Rekenen op Niveau · ${esc(pilotSchool())}</span>
    <h1>${t&&t.welkom?esc(t.welkom):'Welkom bij de rekenpilot'}</h1>
    <p>${t&&t.voorbeeld?'Je oefent met rekenen, precies op jouw niveau. Je begint met een korte instaptoets. Bij elke fout krijg je uitleg. Probeer het met de code <b>DEMO</b>.':'Je oefent een paar maanden met rekenen, precies op jouw niveau. Je begint met een korte instaptoets. Bij elke fout krijg je uitleg.'}</p>${demoFilmKnop()}</div>${schoolLogo('heldlogo')}</div></section>
   <div class="wrap" style="max-width:680px"><div class="kaart pilotkaart">
    <span class="eyebrow" style="color:var(--knop)">Inloggen</span><h3 style="margin:6px 0 0">Log in met je kaartje</h3>
    <label class="label" for="pCode">Inlogcode (staat op je kaartje)</label><input type="text" id="pCode" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="${t&&t.voorbeeld?'DEMO':'KU-ABCDE-FGHJK'}" style="font-size:22px;letter-spacing:.06em">
    <label class="label" for="pNaam">Je voornaam <span class="zacht">(blijft alleen op deze computer)</span></label><input type="text" id="pNaam" autocomplete="off" maxlength="30">
    <div class="pilotuitleg"><b>${t&&t.voorbeeld?'Zo werkt het':'Zo werkt de pilot'}</b><ul>
     <li>Je oefent met rekenen op jouw niveau.</li>
     <li>Je juf of meester ziet hoe het gaat, aan je nummer. Je naam staat er niet bij.</li>
     <li>Je naam gaat niet over internet. Alleen je code en wat je oefent.</li>
     ${t&&t.voorbeeld?'':`<li>Na de pilot wordt alles gewist.</li>
     <li>Wil je stoppen? Dat mag altijd. Zeg het tegen je juf of meester.</li>`}</ul>
     ${t&&t.voorbeeld?'':`<a href="#" onclick="go('pilotInfo');return false">Meer lezen (voor ouders)</a>`}</div>
    <label class="toevink"><input type="checkbox" id="pToe"> ${t&&t.voorbeeld?'Mijn ouder of verzorger weet dat ik hiermee oefen.':'Mijn ouder of verzorger weet dat ik meedoe aan de pilot.'}</label>
    <div class="voet"><button class="knop vol groot" id="pStart" onclick="pilotStart()">Start</button></div></div>
    <p class="zacht mid klein" style="margin-top:18px">Kaartje kwijt? Vraag je juf of meester om een nieuwe code.${SCHOOL?' · <a href="#" onclick="go(\'docentLogin\');return false">Ik ben leerkracht</a>':' · <a href="#" onclick="go(\'inloggen\');return false">Terug</a>'}</p>${installLink()}</div>${VOET()}`;
},
pilotInfo(){
  return `<div class="wrap smal"><h1>Over de pilot</h1><div class="kaart pilotinfo">
   <p>${esc(pilotSchool())} doet mee aan een gratis pilot met Rekenen op Niveau, een rekenprogramma dat zich aanpast aan het niveau van uw kind. De school blijft verantwoordelijk voor de gegevens. De maker van het programma (Op Niveau) verwerkt ze in opdracht van de school, volgens een verwerkersovereenkomst.</p>
   <h3>Wat wordt er opgeslagen?</h3><ul>
    <li>De code van het kaartje, de groep en het nummer op de klassenlijst.</li>
    <li>Wat uw kind oefent: antwoorden, fouten, toetsuitslagen, niveau en oefentijd.</li>
    <li><b>Niet</b>: de naam, het e-mailadres of een foto van uw kind. De voornaam die uw kind invult, blijft alleen op het eigen apparaat. Welke naam bij welk nummer hoort, staat alleen op de papieren lijst van de leerkracht.</li></ul>
   <h3>Waar en wie kan erbij?</h3><ul>
    <li>De gegevens staan in een beveiligde database in de Europese Unie (Ierland). Niemand kan die rechtstreeks openen; alles loopt via het programma.</li>
    <li>De leerkracht ziet met een eigen docentcode alleen de eigen groep. De directie en intern begeleider zien met een kwaliteitscode de hele school, aan de nummers. Het bestuur ziet alleen totalen van de school.</li>
    <li>Er is geen reclame, er worden geen gegevens verkocht of gedeeld, en er wordt niet gevolgd met cookies.</li>
    <li>Bij de voorleesknop gaat alleen de tekst van de opgave naar de voorleesdienst (een voorleesstem van Google via onze eigen server, of de voorleesstem van de computer zelf), geen gegevens van uw kind.</li></ul>
   <h3>Hoe lang?</h3><p>De pilot duurt ongeveer drie maanden${S&&S.pilotEind?' (tot en met '+esc(S.pilotEind)+')':''}. Uiterlijk vier weken na het einde worden alle gegevens gewist. Voor onderzoek naar het effect worden alleen cijfers gebruikt die niet tot een kind te herleiden zijn.</p>
   <h3>Uw rechten</h3><p>Meedoen is vrijwillig en stoppen kan altijd. U kunt vragen welke gegevens er zijn of ze laten wissen. Dat regelt de leerkracht direct vanuit het programma. Vragen over privacy kunt u stellen aan de school.</p>
   <div class="voet" style="justify-content:flex-start"><button class="terug" onclick="go(S&&S.naam?'account':'pilotWelkom')">← Terug</button></div></div></div>${VOET()}`;
},
// welkom (voorpagina) en inloggen staan in voorpagina.js
code(){
  return `<div class="wrap" style="max-width:560px"><div class="kaart mid"><div class="groot">🔐</div>
   <h2 style="margin-top:0">Bewaar deze gegevens goed</h2><p>Hiermee haal je je voortgang terug op een andere iPad of als de app gewist is. <b>Maak nu een screenshot.</b></p>
   <p class="zacht" style="margin-bottom:2px">Leerling-ID</p><div class="code">${esc(S.id)}</div>
   <p class="zacht" style="margin-bottom:2px">Herstelcode</p><div class="code">${esc(S.code)}</div>
   <p class="zacht" style="font-size:14px">Je vindt ze later ook onder Account. Je docent kan ze ook opzoeken.</p>
   <div class="voet" style="justify-content:center"><button class="knop" onclick="go(S.niv?'home':'instapIntro')">Ik heb een screenshot gemaakt</button></div></div></div>`;
},
instapIntro(){
  const opnieuw=!!S.plaatsing;
  return `<section class="foto paginakop" style="${foto('instap')};border-radius:0;min-height:260px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Instaptoets</span><h1>${opnieuw?'Instaptoets opnieuw maken':'Eerst kijken wat je al kunt'}</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>Deze toets bepaalt op welk niveau je begint. Je krijgt ${INSTAP_N} opgaven uit de vier domeinen: <b>Getallen</b>, <b>Verhoudingen</b>, <b>Meten en meetkunde</b> en <b>Verbanden</b>. Je begint op het niveau van je klas. Na elke fout krijg je een opgave van een niveau lager, na twee goede antwoorden achter elkaar een niveau hoger. Zo vinden we precies jouw niveau.</p>
   <ul class="lijst"><li>Het duurt ongeveer 20 minuten.</li><li>Je krijgt tijdens de toets nog geen uitleg. Dat komt daarna, bij het oefenen.</li><li>Kies bij elk antwoord <b>Zeker (!)</b> of <b>Gok (?)</b>. Wees eerlijk: een goed gegokt antwoord telt maar half, zo kom je niet te hoog uit.</li><li>Pak kladpapier. Een rekenmachine mag alleen als het icoontje 🧮 aan staat.</li></ul>
   ${opnieuw?'<p class="zacht">Je huidige niveau wordt vervangen door de uitslag van deze toets. Je oefenvoortgang blijft bewaard.</p>':''}
   <div class="voet"><button class="knop groot" onclick="startInstap()">Start de instaptoets</button></div></div></div>`;
},
home(){
  if(!S.niv) return SCHERMEN.instapIntro();
  const n=S.niv, N=NIVEAUS[n-1]; const totaal=nivB(n);
  const due=fbDue().length, open=fbOpen().length, zf=fbOpen().filter(([k,f])=>f.zf).length;
  const omlaagNu = S.omlaagMelding; if(omlaagNu){ S.omlaagMelding=false; bewaar(false) }
  const domKaart=d=>{ const b=domB(n,d.id), st=domStatus(n,d.id), med=medaille(b), ap=aandachtspunten(n,d.id);
    return `<div class="domkaart" style="--k:${d.k}"><div class="dkkop"><h3>${esc(d.naam)} <span>${b}%</span></h3>${med?`<span class="med" title="${med.n}">${med.e}</span>`:''}</div>
      <div class="dkbody">${donutSvg(b,d.k)}<div><small class="ap">Aandachtspunten</small>${ap.length?`<ul class="aplijst">${ap.map(x=>`<li><button onclick="startOefen({modus:'sub',dom:'${d.id}',sub:'${x.s.id}'})">${esc(x.s.naam)}</button></li>`).join('')}</ul>`:`<p class="zacht klein">${st==='beheerst'?'Dit domein is beheerst.':'Geen: alles staat op zilver.'}</p>`}
      ${st==='check'?'<span class="status check">Klaar voor de check</span>':st==='herkansing'?'<span class="status herk">Terug naar oefenen</span>':''}</div></div>
      <div class="dkvoet"><button class="knop klein" style="background:color-mix(in srgb,${d.k} 70%,#000)" onclick="go('domein',{dom:'${d.id}'})">Bekijk je voortgang</button><button class="knop zacht klein" onclick="startOefen({modus:'domein',dom:'${d.id}'})">Oefen</button></div></div>` };
  const toets = S.diplomas[n] ? `<p>Je hebt de rekentoets van Niveau ${n} gehaald. 🎓</p>` :
    toetsOpen(n) ? `<p>Alle domeinen staan op 80% of hoger. Je mag de rekentoets van Niveau ${n} maken.</p><button class="knop vol" onclick="go('toetsIntro',{niv:${n}})">Start de rekentoets</button>` :
    `<p class="zacht klein">De rekentoets van Niveau ${n} gaat open als alle vier de domeinen op 80% staan.</p>${DOMEINEN.map(d=>`<div class="minirij"><span>${d.kort}</span>${balk(domB(n,d.id),d.k)}<b>${domB(n,d.id)}%</b></div>`).join('')}`;
  return `<section class="foto niveaukop" style="${foto('start',1800)}"><div class="in">
     <div><span class="eyebrow">Niveau ${n} · ${esc(N.ref)}</span><h1>Hallo ${esc(S.naam.trim().split(/\s+/)[0])}!</h1><p><b class="niveautitel">${esc(N.titel)}</b><br>${esc(N.sub)}</p>
     <div class="ladder">${NIVEAUS.map(x=>`<span class="${x.n<n||S.diplomas[x.n]?'af':x.n===n?'nu':''}" title="Niveau ${x.n}">${S.diplomas[x.n]?'✓':x.n}</span>`).join('')}</div></div>
     <button class="knop groot" onclick="startOefen({modus:'slim'})">Verder oefenen</button></div></section>
   <div class="wrap">
   ${omlaagNu?`<div class="kaart melden"><b>We zijn een niveau teruggegaan.</b> De laatste opgaven op Niveau ${n+1} gingen nog lastig. Op Niveau ${n} maak je de basis eerst sterker. Haal de rekentoets van Niveau ${n} en je gaat weer omhoog.</div>`:''}
   ${opdrachtKaart()}
   <div class="gotdash">
    <aside class="kaart totaal"><h3 class="kaartkop">Totaaloverzicht</h3>
      ${ringenSvg(DOMEINEN.map(d=>({b:domB(n,d.id),k:d.k})),totaal+'%')}
      <div class="legenda">${DOMEINEN.map(d=>`<span><i style="background:${d.k}"></i>${d.kort} ${domB(n,d.id)}%</span>`).join('')}</div>
      <div class="cijfers"><div><span class="getal">${S.aantal||0}</span><small>opgaven</small></div><div><span class="getal">${Object.keys(S.diplomas).length}</span><small>toetsen gehaald</small></div><div><span class="getal">${Math.round((S.tijd||0)/60)}</span><small>minuten</small></div></div>
    </aside>
    <div class="domgrid">${DOMEINEN.map(domKaart).join('')}</div>
    <aside class="rechterkol">
      ${weekKaart()}
      <div class="kaart"><h3 class="kaartkop">Verder werken</h3>
        <button class="verder" onclick="startOefen({modus:'slim'})"><b>Slim oefenen</b><small>10 opgaven, precies op wat je nodig hebt</small><span>›</span></button>
        <button class="verder" onclick="startFit()"><b>Rekenfit · 2 minuten</b><small>Kale sommen, vlot en foutloos${S.fit?` · record ${S.fit.best}`:''}</small><span>›</span></button>
        ${due?`<button class="verder rood" onclick="startOefen({modus:'fouten'})"><b>Herhaal je fouten (${due})</b><small>${zf?zf+' keer "Zeker én fout": die eerst':'Ze komen terug tot je ze 2× goed hebt'}</small><span>›</span></button>`:''}
      </div>
      ${planningKaart()}
      <div class="kaart"><h3 class="kaartkop">Jouw rekentoets</h3>${toets}</div>
      <div class="kaart"><h3 class="kaartkop">Foutenbank</h3><p class="klein" style="margin:0 0 10px">${open?`${open} onderdelen staan nog open${zf?`, waarvan ${zf} "Zeker én fout"`:''}.`:'Je foutenbank is leeg. Netjes!'}</p><button class="knop zacht klein vol" onclick="go('fouten')">Bekijk foutenbank</button></div>
      <div class="kaart"><h3 class="kaartkop">Badges</h3><div class="badges">${BADGES.map(b=>`<span class="${S.badges.includes(b.id)?'':'nee'}" title="${esc(b.naam+': '+b.uit)}">${b.e}</span>`).join('')}</div></div>
    </aside></div></div>${VOET()}`;
},
domein(p){
  const d=DOM[p.dom]; const n=p.niv||S.niv; const subs=SUBDOMEINEN[p.dom]; const b=domB(n,p.dom);
  const todo=subs.map(s=>{ const lds=ldsVan(n,p.dom,s.id); if(!lds.length) return '';
    return `<div class="todo ${p.sub===s.id?'uit':''}"><h4>${esc(s.naam)} <span>${subB(n,p.dom,s.id)}%</span></h4>${lds.map(l=>{ const x=ldS(l.id); const fase=x.tr===0?'Nog niet gestart':x.b>=DREMPEL?'Beheerst':['','Fase 1 · voorbeeld','Fase 2 · invulsom','Fase 3 · zelf doen'][x.tr];
      return `<button class="todoitem" onclick="startOefen({modus:'ld',ld:'${l.id}',niv:${n}})"><span class="vink ${x.b>=DREMPEL?'ja':x.n?'half':''}">${x.b>=DREMPEL?'✓':''}</span><span><b>${esc(l.naam)}</b><small>${fase}${x.n?` · ${Math.round(x.b)}%`:''}${x.hd?` · 📅 herhalen ${wanneerTekst(x.hd)}`:''}</small></span>${S.fb[l.id]&&!S.fb[l.id].opgelost?'<em title="In je foutenbank">!</em>':''}</button>` }).join('')}</div>` }).join('');
  const nivKeuze=`<div class="nivkeuze">${NIVEAUS.map(x=>`<button class="${x.n===n?'aan':''}" ${x.n>S.niv?'disabled':''} onclick="go('domein',{dom:'${p.dom}',niv:${x.n}})">${x.n}</button>`).join('')}</div>`;
  return `<section class="foto paginakop" style="${foto(p.dom)};border-radius:0;min-height:230px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button><span class="eyebrow" style="color:${d.k};display:block;margin-top:10px">Niveau ${n} · ${b}%</span><h1>${esc(d.naam)}</h1></div></section>
   <div class="wrap"><div class="domlayout">
    <div class="kaart wielkaart"><div class="wielkop"><h3 class="kaartkop">Jouw voortgang per onderdeel</h3>${nivKeuze}</div>${wielSvg(p.dom,n)}
      <div class="wiellegenda"><span><i style="background:${d.k}"></i>beheerst (80%+)</span><span><i style="background:${d.k};opacity:.62"></i>op weg (50%+)</span><span><i style="background:${d.k};opacity:.32"></i>gestart</span><span><i style="background:var(--ring-leeg)"></i>nog niet gestart</span></div>
      <p class="zacht klein mid">Binnen is Niveau 1, buiten Niveau 12. Tik op een vakje om dat onderdeel en niveau te bekijken.</p>
      <div class="voet" style="justify-content:center"><button class="knop" style="background:color-mix(in srgb,${d.k} 70%,#000)" onclick="startOefen({modus:'domein',dom:'${p.dom}',niv:${n}})">Oefen ${esc(d.naam.toLowerCase())}${n!==S.niv?' (Niveau '+n+')':''}</button></div></div>
    <aside class="kaart todokaart"><h3 class="kaartkop">To do · Niveau ${n}</h3>${todo||'<p class="zacht">Geen onderdelen op dit niveau.</p>'}</aside>
   </div></div>${VOET()}`;
},
niveaus(){
  return `<section class="foto paginakop" style="${foto('niveaus')};border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Jouw route</span><h1>Niveau 1 tot en met 12</h1></div></section>
   <div class="wrap"><div class="levels">${NIVEAUS.map(x=>{ const dicht=x.n>S.niv; const b=dicht?0:nivB(x.n); const dip=S.diplomas[x.n];
    return `<div class="levelkaart ${dicht?'dicht':''}"><div class="boven"><span>Niveau ${x.n} · ${esc(x.ref)}</span><span>${dip?'🎓':x.n===S.niv?'📍':dicht?'🔒':''}</span></div><h3>${esc(x.titel)}</h3><p>${esc(x.sub)}</p>
     ${dicht?'':`${DOMEINEN.map(d=>`<div class="minirij"><span>${d.kort}</span>${balk(domB(x.n,d.id),d.k)}<b>${domB(x.n,d.id)}%</b></div>`).join('')}`}
     <div class="onder">${dicht?'<span class="zacht">Haal eerst de toets van het niveau ervoor</span>':`<button class="knop zacht klein" onclick="startOefen({modus:'slim',niv:${x.n}})">Oefen dit niveau</button>`}${dip?`<span class="zacht">${dip.score}%</span>`:''}</div></div>` }).join('')}</div>
   <p class="zacht" style="margin-top:20px">Niveau 5 oefent op 1F-niveau, Niveau 6 op 1S-niveau (streefniveau eind basisschool), Niveau 8 op 2F-niveau en Niveau 12 op 3F-niveau. Jouw doel: Niveau ${doelNiveau(S.klas)}.</p></div>${VOET()}`;
},
fouten(){
  const open=fbOpen().sort((a,b)=>(b[1].zf-a[1].zf)||(b[1].t-a[1].t));
  const opgelost=Object.entries(S.fb).filter(([k,f])=>f.opgelost&&LD[k]).length;
  return `<section class="foto paginakop" style="${foto('fouten')};border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Foutenbank</span><h1>Fouten zijn er om van te leren</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>Elke fout komt hier terug, met andere getallen. Na <b>2 keer achter elkaar goed</b> is hij opgelost. Bij <b>Zeker én fout</b> (je dacht dat je het wist) moet het 3 keer goed. ${opgelost?`Je hebt al ${opgelost} fouten opgelost.`:''}</p>
   ${open.length?`<div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefen({modus:'fouten'})">Herhaal nu (${Math.min(10,open.length)})</button></div>`:''}
   ${open.map(([k,f])=>{ const l=LD[k]; return `<div class="rij"><span class="fbicoon ${f.zf?'zf':''}">${f.zf?'!':'?'}</span><div style="flex:1"><b>${esc(l.naam)}</b><br><small class="zacht">Niveau ${l.niv} · ${DOM[l.dom].naam} · jouw antwoord: ${esc(f.gegeven||'–')} · goed: ${esc(f.juist||'–')} · ${f.rij||0}/${f.nodig} keer goed · terug ${wanneerTekst(f.dueT||Date.now())}</small></div><button class="knop zacht klein" onclick="startOefen({modus:'ld',ld:'${k}',niv:${l.niv}})">Oefen</button></div>` }).join('')||'<p class="zacht">Er staan geen open fouten in je foutenbank.</p>'}
   </div></div>${VOET()}`;
},
klasKiezen(){
  return `<div class="wrap" style="max-width:560px"><div class="kaart"><span class="eyebrow" style="color:var(--knop)">Nieuw in Rekenen op Niveau</span><h2 style="margin-top:6px">In welke groep of klas zit je?</h2>
   <p>Rekenen op Niveau loopt nu van groep 3 tot het eindniveau van het vwo. Kies je groep of klas. Je voortgang blijft gewoon bewaard.</p>${klasSelect('kKlas',S.klas)}
   <div class="voet"><button class="knop vol" onclick="kiesKlas()">Opslaan</button></div></div></div>`;
},
account(){
  return `<div class="wrap smal"><h1>Account</h1><div class="kaart">
   ${S.pilot?`<p><b>${esc(S.naam)}</b> · ${esc(S.klas)}${S.pilotNr?' · nummer '+S.pilotNr:''} · ${esc(S.pilotSchool||'')}${S.demo?' · <b>demo</b>':''}</p>
   <p class="zacht" style="margin-bottom:2px">Inlogcode (staat op je kaartje)</p><div class="code">${esc(S.code||'–')}</div>
   <p class="klein zacht">Je voornaam staat alleen op deze computer. <a href="#" onclick="go('pilotInfo');return false">Over de pilot en je gegevens</a></p>`:
   S.gezin?`<p><b>${esc(S.naam)}</b> · ${esc(S.klas)} · thuis met ouderaccount</p>
   <p class="klein zacht">Naam en groep past je ouder aan op <a href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">op-niveau.nl</a>.${S.toegang&&S.toegang.tot?' Abonnement loopt tot '+datumKort(S.toegang.tot)+'.':''}</p>`:
   `<p><b>${esc(S.naam)}</b> · ${esc(S.klas)} · <a href="#" onclick="go('klasKiezen');return false">groep of klas wijzigen</a></p>
   <p class="zacht" style="margin-bottom:2px">Leerling-ID</p><div class="code">${esc(S.id||'–')}</div>
   <p class="zacht" style="margin-bottom:2px">Herstelcode</p><div class="code">${esc(S.code||'–')}</div>`}
   <p>${syncLabel()}</p>${syncStatus==='fout'&&syncFout?`<p class="klein zacht">Reden: ${esc(syncFout)}</p>`:''}
   <div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="sync().then(()=>{ go('account'); if(syncStatus==='fout') melding('Opslaan lukte niet: '+esc(syncFout),9000) })">Nu opslaan</button><button class="knop zacht" onclick="zetRustig(!S.rustig)">${S.rustig?'Rustige modus uitzetten':'Rustige modus aanzetten'}</button><button class="knop zacht" onclick="zetTafelkaart(!S.tafelkaart)">${S.tafelkaart?'Tafelkaart uitzetten':'Tafelkaart als hulpmiddel'}</button><button class="knop zacht" onclick="go('instapIntro')">Instaptoets opnieuw</button><button class="knop zacht" onclick="document.body.classList.toggle('th-nacht');S.th=document.body.classList.contains('th-nacht')?'nacht':'';bewaar(false)">Donker thema</button><button class="knop rand" onclick="uitloggen()">Uitloggen</button></div></div>${steunKaart()}${installLink()}</div>`;
},
quiz(){ return quizHtml() },
uitslag(p){ return p.html },
};

// ===================================================================
// Oefensessies, instaptoets en rekentoets (één quizscherm)
// ===================================================================
let SES=null;
function startOefen(ctx){
  ctx=Object.assign({niv:ctx.niv||S.niv},ctx);
  const titel = ctx.opdracht?'Opdracht van je docent': ctx.modus==='fouten'?'Herhaal je fouten': ctx.modus==='herhaal'?'Herhaalmomenten': ctx.modus==='ld'?LD[ctx.ld].naam : ctx.modus==='sub'?subVan(ctx.dom,ctx.sub).naam : ctx.modus==='domein'?DOM[ctx.dom].naam : 'Slim oefenen';
  SES={soort:'oefen',ctx,titel,n:ctx.modus==='fouten'?Math.min(10,Math.max(1,fbOpen().length)):ctx.modus==='herhaal'?Math.min(10,Math.max(1,herhaalNu())):ctx.n||(rekenSteun()?6:10),i:0,res:[],recent:[],start:{b:DOMEINEN.map(d=>domB(ctx.niv,d.id)),ld:{}}};
  volgendeItem();
}
function volgendeItem(){
  if(SES.i>=SES.n) return eindeSessie();
  let it;
  if(SES.soort==='oefen'&&SES.wachtrij&&SES.wachtrij.length) it=SES.wachtrij.shift();
  else if(SES.soort==='oefen'){ if(SES.noodrem){ const ld=SES.noodrem; SES.noodrem=null; it=succesItem(SES.ctx,ld) }
    if(!it) it=volgende(Object.assign({},SES.ctx,{recent:SES.recent})); if(!it) return eindeSessie() }
  else if(SES.soort==='instap') it=SES.blok[SES.bi];
  else it=SES.items[SES.i];
  toonItem(it);
}
function toonItem(it){ Q={it,keuze:null,klaar:false,start:Date.now()}; oefenActief=true; go('quiz') }
function quizHtml(){
  const it=Q.it, ld=LD[it.ld], d=DOM[it.dom];
  const dots = `<div class="voortgang">${Array.from({length:SES.n},(_,i)=>`<i class="${i<SES.res.length?(SES.res[i]?'g':'f'):i===SES.i?'nu':''}"></i>`).join('')}</div>`;
  const label = it.bron==='spiegel'?'Spiegelvraag · zelfde denkstap, andere getallen':it.bron==='succes'?'Even iets wat je al goed kunt':it.bron==='herhaal'?'Uit je foutenbank':it.bron==='onderhoud'?'Herhaalmoment · haal op wat je al kon':TREDE_LABEL[it.vorm];
  const fase = SES.soort==='oefen'&&it.bron!=='spiegel'&&it.bron!=='succes'&&it.bron!=='herhaal'&&it.bron!=='onderhoud'?(it.trede===1?'Fase 1':it.trede===2?'Fase 2':'Fase 3'):'';
  const rm = it.rm?`<button class="rmknop" onclick="toonRekenmachine()" title="Rekenmachine">🧮 Rekenmachine</button>`:`<span class="rmknop dicht" title="Rekenmachine niet toegestaan">🧮 Uit het hoofd of op kladpapier</span>`;
  const tk = tafelkaartKnop(it);
  const knoppen = (it.vorm==='faded1'||it.vorm==='v3') ? `<button class="knop" id="kCheck" onclick="indienen(null)">Controleer</button>`
     : `<button class="knop zekerknop" onclick="indienen(true)" title="Ik weet het zeker"><b>!</b> Zeker</button><button class="knop gokknop" onclick="indienen(false)" title="Ik gok"><b>?</b> Gok</button>`;
  return `<div class="wrap" id="qz"><div class="top"><button class="terug" onclick="stopSessie()">← Stoppen</button><h1>${esc(SES.titel)}</h1>${SES.soort==='instap'?`<span class="chip">Niveau ${it.niv}</span>`:''}${SES.soort==='toets'?`<span class="chip">Vraag ${SES.i+1} van ${SES.n}</span>`:''}</div>${dots}
   <div class="kaart" style="--k:${d.k}"><div class="qkop"><span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · ${esc(subVan(it.dom,it.sub).naam)}</span><span class="zacht klein">${esc(label)}${fase?' · '+fase:''}</span><button class="rmknop" onclick="voorlezen()" title="Lees de opgave voor">🔊 Lees voor</button>${tk}${SES.soort==='oefen'?'<button class="rmknop" onclick="toonModel()" title="Strook of getallenlijn om het uit te denken">✏️ Model</button>':''}${rm}</div>
   <div id="qbody">${leeropdrachtHtml(it)}${modelSteun(it)}${schatHtml(it)}${schemaHtml(it)}${itemHtml(it)}</div>
   <div id="modelpaneel" class="modelpaneel" hidden></div>
   <div id="qfb"></div>
   <div class="voet" id="qknoppen">${knoppen}</div></div></div><div id="rekenmachine" hidden></div>`;
}
function naRender(){
  if(Q&&!Q.t0) Q.t0=Date.now();
  try{ woordenMarkeren($('#qbody')) }catch(e){}
  schatNaRender();
  try{ schemaNaRender() }catch(e){ console.warn(e) }
  const a=$('#antw'); if(a&&!('ontouchstart' in window)) a.focus();
  $$('#qbody input').forEach(x=>x.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); enterGedrukt() } }));
  if(Q.it.vorm==='v3') $('#kCheck').textContent='Verder';
  if(!rendertGoed()) return opgaveOverslaan(); _overslaan=0;
  steunNaRender();
}
// Vangnet: rendert een opgave niet goed (lege kolom, onzichtbare knoppen, NaN in de tekst),
// dan krijgt de leerling een vervangende opgave in plaats van vast te lopen.
let _overslaan=0;
function rendertGoed(){
  try{ const it=Q.it, b=$('#qbody'); if(!b) return false;
    const zicht=e=>!!e&&e.getClientRects().length>0&&e.offsetWidth>0&&e.offsetHeight>0;
    if(/undefined|NaN|\[object Object\]/.test(b.textContent)) return false;
    if(it.vorm==='koppel'){ const k=$$('#qbody .kp'); return k.length===2*it.paren.length&&k.every(zicht) }
    if(it.vorm==='mc'||it.vorm==='faded1'){ const o=$$('#qbody .optie'); return o.length>=2&&o.every(zicht) }
    if(it.vorm==='open'||it.vorm==='faded2'){ const i=$$('#qbody input'); return !i.length||i.some(zicht) }
    return true }catch(e){ return true }
}
function opgaveOverslaan(){
  const it=Q.it; _overslaan++;
  try{ if(typeof SJ!=='undefined'&&SJ.blok&&!SJ.blok.includes(it.ld+'|'+it.vorm)) SJ.blok.push(it.ld+'|'+it.vorm) }catch(e){}
  try{ event({t:'item',sj:it.ld+'|'+it.vorm,ld:it.ld,vorm:it.vorm,niv:it.niv,skip:true,render:false}) }catch(e){}
  if(_overslaan>5){ _overslaan=0; melding('Deze opgave kon niet worden getoond. Probeer het zo nog eens.'); return go('home') }
  if(SES.soort==='oefen') return setTimeout(volgendeItem,0);
  // instap of toets: vervang door een opgave van hetzelfde niveau (liefst hetzelfde domein), open of meerkeuze
  const zelfde=LDS.filter(l=>l.niv===it.niv&&l.id!==it.ld&&l.dom===it.dom), kand=zelfde.length?zelfde:LDS.filter(l=>l.niv===it.niv&&l.id!==it.ld);
  let nieuw=null; for(const l of shuffle(kand)){ try{ nieuw=maakItem(l.id,{trede:3,vorm:l.opties?'mc':'open',bron:it.bron}); break }catch(e){} }
  if(!nieuw){ melding('Deze opgave kon niet worden getoond.'); return go('home') }
  if(SES.soort==='instap') SES.blok[SES.bi]=nieuw; else if(SES.items) SES.items[SES.i]=nieuw;
  setTimeout(()=>toonItem(nieuw),0);
}
// Enter is geen keuze: de leerling kiest zelf Zeker of Gok (anders klopt "Zeker én fout" niet)
function enterGedrukt(){
  if(!Q||Q.klaar) return; if(Q.it.vorm==='faded1'||Q.it.vorm==='v3') return indienen(null);
  const k=$$('.zekerknop,.gokknop'); k.forEach(b=>{ b.classList.toggle('pols',false); void b.offsetWidth; b.classList.add('pols') }); if(k[0]) k[0].focus();
  melding('Kies <b>! Zeker</b> of <b>? Gok</b>.',2500);
}
function stopSessie(){
  if(SES&&SES.soort==='toets'&&!confirm('Wil je stoppen met de toets? Je antwoorden tellen dan niet.')) return;
  if(SES&&SES.soort==='instap'&&!confirm('Wil je stoppen met de instaptoets? Je kunt hem later opnieuw starten.')) return;
  try{ if(Q&&!Q.klaar&&Q.it&&Q.t0&&Date.now()-Q.t0>15000) itemEvent(Q.it,{},true) }catch(e){}   // gestopt midden in een opgave = overgeslagen
  bewaar(); go(S.niv?'home':'instapIntro');
}

function indienen(zeker){
  if(!Q||Q.klaar) return;
  const it=Q.it;
  if(it.vorm==='v3') return v3Stap();
  if(!heeftAntwoord()){ melding('Vul eerst je antwoord in.'); return }
  { const a=$('#antw'), w=a&&!a.disabled?a.value.trim():''; // 2.125: duizendtal of komma bedoeld?
    if(!Q.puntGevraagd&&/^-?\d{1,3}\.\d{3}$/.test(w)&&typeof it.antw==='number'&&!Number.isInteger(it.antw)){ Q.puntGevraagd=true; melding(`Bedoel je <b>${esc(w.replace('.',''))}</b> of <b>${esc(w.replace('.',','))}</b>? Een kommagetal schrijf je met een komma. Pas je antwoord aan of druk nog een keer.`,6000); a.focus(); return } }
  Q.klaar=true; const res=nakijk(); res.zeker=zeker; Q.res=res;
  if(Q.hint){ res.metHint=true; res.zeker1=Q.hint.zeker }
  // Hintladder (oefenen, open vraag): bij de eerste fout eerst een hint en nog één poging, pas daarna de uitwerking.
  if(!res.goed&&!Q.hint&&hintMogelijk(it)) return toonHint(it,res);
  $$('#qbody input,#qbody select,#qbody textarea').forEach(x=>x.disabled=true);
  if(it.vorm==='sab'&&res.goed) S.sabGoed=(S.sabGoed||0)+1;
  if(!Q.hint) try{ itemEvent(it,res) }catch(e){}
  if(SES.soort==='instap') return instapAntwoord(res);
  if(SES.soort==='toets'){ SES.res.push(res.goed); SES.antw.push({it,res}); SES.i++; return volgendeItem() }
  // oefenen: verwerken + feedback
  onthoudBegin(it); verwerk(it,res);
  if(it.bron!=='spiegel'){ SES.res.push(res.goed); SES.recent.push(it.ld) }
  toonFeedback(it,res);
}
// ---------- hintladder ----------
// Stap 1: een hint (de denkfout die bij het antwoord past, of de eerste stap van de uitwerking zonder uitkomst) en nog één
// poging. Stap 2 (weer fout): de gewone feedback met model en uitwerking. Goed na een hint telt als invulsom en de
// opgave komt terug in de foutenbank. De itemanalyse gebruikt alleen de eerste poging.
function hintMogelijk(it){ const ld=LD[it.ld]; return SES&&SES.soort==='oefen'&&it.vorm==='open'&&it.trede===3&&it.bron!=='spiegel'&&!!ld.stappen }
function hintTekst(it,res){
  const ld=LD[it.ld];
  if(res.fb&&res.mis&&res.mis!=='eenheid') return `<p><b>Je antwoord past bij een bekende denkfout.</b> ${res.fb}</p>`;
  if(res.fb) return `<p>${res.fb}</p>`;
  let st=[]; try{ st=ld.stappen(it.v) }catch(e){}
  const eerste=st.find(x=>x&&x[0]); if(!eerste) return '';
  return `<p><b>Hint · begin zo:</b> ${String(eerste[0]).replace(/\{\?\}/,'…')}</p>`;
}
function toonHint(it,res){
  try{ itemEvent(it,res) }catch(e){}
  Q.hint={zeker:res.zeker,gegeven:res.gegeven}; Q.klaar=false;
  const h=hintTekst(it,res)||'<p>Lees de vraag nog eens rustig. Welke getallen heb je nodig, en welke bewerking?</p>';
  $('#qfb').innerHTML=`<div class="fb hint" role="status"><b>Nog niet goed. Probeer het nog één keer.</b>${h}</div>`;
  const a=$('#antw'); if(a){ a.value=''; a.focus() }
  try{ woordenMarkeren($('#qfb')) }catch(e){}
}
function toonFeedback(it,res){
  const fb=$('#qfb'), kn=$('#qknoppen');
  if(res.goed){
    const extra = res.metHint?'Goed! Met de hint lukte het. Deze opgave komt later nog eens terug, dan zonder hint.': it.bron==='spiegel'?'Het kwartje is gevallen. 👍': it.vorm==='faded1'?'Precies. Nu ga je het zelf proberen.': res.zeker===false?'Goed! Je gokte, maar het klopte. Volgende keer durf je vast "Zeker".':it.niv<=4?['Goed zo! ⭐','Knap gedaan! 🌟','Top, helemaal goed! ⭐'][Math.floor(Math.random()*3)]:'Goed!';
    fb.innerHTML=`<div class="fb goed"><b>${extra}</b>${res.fb&&['sab','kleur','kies2','nietbij','vergelijk'].includes(it.vorm)?`<p>${res.fb}</p>`:''}${herhaalInfo(it,res)}${uitwerkingHtml(it)?`<details><summary>Bekijk de uitwerking</summary>${uitwerkingHtml(it)}</details>`:''}</div>`;
    kn.innerHTML=`<button class="knop" onclick="naVraag()">Volgende →</button>`;
  } else {
    const zf=res.zeker===true&&it.bron!=='spiegel'?`<p class="zf">Je was zeker, maar het was fout. Juist deze vraag komt extra vaak terug.</p>`:'';
    fb.innerHTML=`<div class="fb fout"><b>Nog niet goed.</b>${res.fb?`<p>${res.fb}</p>`:''}${it.vorm!=='sab'&&it.vorm!=='faded1'?`<p>Het goede antwoord is <b>${esc(res.juist)}</b>.</p>`:''}${zf}${ordegrootteTip(it,res)}${herhaalInfo(it,res)}</div>
      <div class="anders"><span class="eyebrow" style="color:var(--knop)">Andere uitleg</span>${andersHtml(it)}${uitwerkingHtml(it)?`<details ${it.vorm==='faded1'?'':'open'}><summary>Uitwerking stap voor stap</summary>${uitwerkingHtml(it)}</details>`:''}</div>`;
    const spiegel = it.bron!=='spiegel' && it.vorm!=='faded1';
    kn.innerHTML = spiegel?`<button class="knop" onclick="naarSpiegel()">Probeer een spiegelvraag →</button>`:`<button class="knop" onclick="naVraag()">Volgende →</button>`;
    if(it.bron==='spiegel'){   // frustratie-noodrem: niet nog een keer dezelfde denkstap, eerst weer succes
      const f=S.fb[it.ld]; if(SES.soort==='oefen') SES.noodrem=it.ld;
      fb.insertAdjacentHTML('beforeend',`<p class="noodrem">Deze is nog even lastig, en dat is helemaal normaal. ${f&&f.geparkeerd?'We parkeren hem: over 2 dagen komt hij terug in je foutenbank.':'Je oefent dit onderdeel later nog eens.'} Nu eerst iets wat je al goed kunt.</p>`) }
  }
  try{ meldKnop(it,res) }catch(e){}
  try{ woordenMarkeren(fb) }catch(e){}
  fb.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function naarSpiegel(){ const vorig=Q.it; const sp=spiegelVan(vorig); Q={it:sp,keuze:null,klaar:false,vorigeFout:vorig.key}; go('quiz') }
function naVraag(){
  SES.i=SES.res.length;
  if(checkVastgelopen()) melding('Dit gaat nog lastig. Bij een paar onderdelen krijg je weer eerst een uitgewerkt voorbeeld.',5000);
  if(checkNiveauOmlaag()){ S.omlaagMelding=true; bewaar(); melding('We gaan een niveau terug om de basis sterker te maken.',5000); return go('home') }
  volgendeItem();
}
function eindeSessie(){
  oefenActief=false; planSync(800,true); try{ opdrachtBijwerken() }catch(e){} const g=SES.res.filter(x=>x).length, n=SES.res.length; const niv=SES.ctx.niv;
  const nu=DOMEINEN.map(d=>domB(niv,d.id));
  const rijen=DOMEINEN.map((d,i)=>{ const v=SES.start.b[i], w=nu[i]; return w!==v?`<div class="minirij"><span>${d.kort}</span>${balk(w,d.k)}<b>${w}%</b><small class="${w>v?'plus':'min'}">${w>v?'+':''}${w-v}</small></div>`:'' }).join('');
  const open=toetsOpen(S.niv);
  go('uitslag',{html:`<div class="wrap smal"><div class="kaart mid"><div class="groot">${g/n>=.8?'🚀':g/n>=.5?'💪':'🧠'}</div><h2 style="margin-top:0">${g} van de ${n} goed</h2>
    <p class="zacht">${g/n>=.8?'Sterk gewerkt!':g/n>=.5?'Goed bezig. De fouten komen later terug in je foutenbank.':'Lastige ronde. Juist hiervan leer je het meest: je fouten komen terug met uitleg.'}</p>
    ${rijen?`<div style="text-align:left;margin:18px 0">${rijen}</div>`:''}
    ${ditKunJeNuHtml()}
    ${open?`<div class="kaart melden"><b>Alle domeinen staan op 80% of meer.</b> Je mag de rekentoets van Niveau ${S.niv} maken.</div>`:''}
    <div class="voet" style="justify-content:center"><button class="knop zacht" onclick="go('home')">Naar dashboard</button>${open?`<button class="knop" onclick="go('toetsIntro',{niv:${S.niv}})">Naar de rekentoets</button>`:`<button class="knop" onclick="startOefen(SES.ctx)">Nog een ronde</button>`}</div></div></div>`});
}

// ---------- drie antwoorden vergelijken ----------
function v3Stap(){
  const it=Q.it; Q.v3fase=(Q.v3fase||0)+1;
  if(Q.v3fase===1){
    if(($('#eigen').value||'').trim().length<5){ Q.v3fase=0; melding('Schrijf eerst kort je eigen aanpak op.'); return }
    $('#eigen').disabled=true; const a=[it.v3.goed,it.v3.bijna,it.v3.fout];
    $('#v3deel2').hidden=false; $('#v3deel2').innerHTML=`<label class="label">Stap 2 · Beoordeel deze drie antwoorden</label>${it.v3volg.map((k,j)=>`<div class="v3ant"><p>${a[k]}</p><div class="segment" data-j="${j}">${['Goed','Bijna goed','Fout'].map((t,x)=>`<button onclick="kiesV3(${j},${x})" data-x="${x}">${t}</button>`).join('')}</div></div>`).join('')}`;
    $('#kCheck').textContent='Controleer'; return;
  }
  if(Q.v3fase===2){
    Q.v3k=Q.v3k||{}; if(Object.keys(Q.v3k).length<3){ Q.v3fase=1; melding('Beoordeel alle drie de antwoorden.'); return }
    const goed=it.v3volg.every((k,j)=>Q.v3k[j]===k);
    $$('.segment').forEach(s=>{ const j=+s.dataset.j; $$('button',s).forEach(b=>{ const x=+b.dataset.x; if(x===it.v3volg[j]) b.classList.add('goed'); else if(x===Q.v3k[j]) b.classList.add('fout'); b.disabled=true }) });
    Q.v3goed=goed;
    $('#qfb').innerHTML=`<div class="fb ${goed?'goed':'fout'}"><b>${goed?'Je hebt alle drie goed beoordeeld.':'Niet alle beoordelingen kloppen. Kijk naar de groene vakjes.'}</b><p><b>Kijkwijzer</b></p><ul>${it.v3.kijkwijzer.map(k=>`<li>${k}</li>`).join('')}</ul></div>
      <label class="label">Stap 3 · Vergelijk met jouw aanpak. Hoe was die?</label><div class="segment" id="zelf">${['Goed','Bijna goed','Nog niet goed'].map((t,x)=>`<button onclick="Q.zelf=${x};$$('#zelf button').forEach((b,i)=>b.classList.toggle('kies',i===${x}))">${t}</button>`).join('')}</div>`;
    $('#kCheck').textContent='Afronden'; return;
  }
  if(Q.zelf==null){ Q.v3fase=2; melding('Kies hoe jouw eigen aanpak was.'); return }
  Q.klaar=true; const res={goed:Q.v3goed,zeker:null,gegeven:'Eigen aanpak: '+['goed','bijna','nog niet'][Q.zelf]+' · '+($('#eigen').value||'').slice(0,120),juist:'',mis:''};
  try{ itemEvent(it,res) }catch(e){}
  if(SES.soort==='toets'){ SES.res.push(res.goed); SES.antw.push({it,res}); SES.i++; return volgendeItem() }
  onthoudBegin(it); verwerk(it,res); SES.res.push(res.goed); SES.recent.push(it.ld);
  $('#qknoppen').innerHTML=`<button class="knop" onclick="naVraag()">Volgende →</button>`;
}
function kiesV3(j,x){ Q.v3k=Q.v3k||{}; Q.v3k[j]=x; $$(`.segment[data-j="${j}"] button`).forEach(b=>b.classList.toggle('kies',+b.dataset.x===x)) }

// ---------- opstart ----------
function start(){
  laad();
  try{ const g=sessionStorage.getItem('proef-groep'); if(DEV&&g&&!sessionStorage.getItem('proef-klaar')){ sessionStorage.setItem('proef-klaar','1'); S=devStaat(1); S.klas='groep '+g; bewaar(false); return go('dev') } }catch(e){}
  if(S&&S.th==='nacht') document.body.classList.add('th-nacht');
  hulpstandToepassen();
  if(location.hash==='#docent') return go('docentLogin');
  if(gezinOpstart()) return;
  if(location.hash==='#installeren') return go('installeren');
  if(location.hash==='#school') window.VP_SCHOOLINLOG=true;
  if(!S||!S.naam) return go(location.hash==='#inloggen'||location.hash==='#school'?'inloggen':'welkom');
  if(!KLASSEN.includes(S.klas)) return go('klasKiezen');
  if(!S.niv) return go('instapIntro');
  go('home'); planSync(1500); setTimeout(()=>{ try{ haalSjablonen() }catch(e){} },2500);
}

// Rustige modus (dyscalculie, dyslexie, prikkelgevoelig): meer ruimte, rustiger beeld, geen bewegingen, 50% extra tijd bij oefentoetsen.
function zetRustig(aan){ S.rustig=aan; bewaar(false); hulpstandToepassen(); melding(aan?'Rustige modus staat aan.':'Rustige modus staat uit.'); if(scherm==='account') go('account') }

// ===== Thuis met ouderaccount (ouderabonnement) =====
// De ouder maakt op op-niveau.nl (account) een koppelcode. Op het apparaat van het kind vult het kind (of de ouder) die code in,
// of opent de link …/?koppel=ABCD-EFGH. Daarna slaat de app de voortgang op in de ouderomgeving (Supabase, EU) in plaats
// van in de Google Sheet. Het kind heeft geen e-mailadres of wachtwoord nodig.
// GEZIN.url = de ouderomgeving (Supabase-project Op Niveau, EU). Leeg maken = in de app niets meer van te zien.
const GEZIN = { url:(typeof window!=='undefined'&&window.GEZIN_URL)||'https://pgdnappzbdlukhtjpkhk.supabase.co', portaal:'https://op-niveau.nl/account.html' };
const GEZIN_APP = (typeof APP_NAAM!=='undefined'&&/taal/i.test(APP_NAAM))?'taal':'rekenen';
// Codevelden (data-code="aantal groepen van 4"): hoofdletters vanzelf, het streepje komt vanzelf, plakken van een hele code werkt ook.
if (typeof document !== "undefined") document.addEventListener('input', e => {
  const el = e.target, n = el && el.dataset ? +el.dataset.code : 0; if (!n) return;
  const max = n * 4, schoon = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let ruw = el.value;
  // geplakt met tekst eromheen (bijvoorbeeld "Accountcode: ABCD-EFGH-…")? Pak dan alleen de code.
  if (schoon(ruw).length > max) { const m = ruw.toUpperCase().match(new RegExp('[A-Z0-9]{4}(?:[-\\s]?[A-Z0-9]{4}){' + (n - 1) + '}')); if (m) ruw = m[0]; }
  const pos = el.selectionStart == null ? ruw.length : el.selectionStart, aanEind = pos >= el.value.length;
  const s = schoon(ruw).slice(0, max), voor = Math.min(schoon(el.value.slice(0, pos)).length, s.length);
  let v = (s.match(/.{1,4}/g) || []).join('-');
  if (s.length && s.length % 4 === 0 && s.length < max && !String(e.inputType || '').startsWith('delete')) v += '-';
  if (v === el.value) return;
  el.value = v;
  const p = aanEind ? v.length : voor + Math.floor(Math.max(voor - 1, 0) / 4);
  try { el.setSelectionRange(p, p); } catch (_) {}
});
const gezinUrl = ()=>GEZIN.url?GEZIN.url.replace(/\/$/,'')+'/functions/v1/app?app='+GEZIN_APP:'';
const GEZIN_SCHOON = c=>String(c||'').toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,12);
// iPad/iPhone in Safari (niet vanaf het beginscherm)
const GEZIN_IOS_SAFARI = (()=>{ try{ const ua=navigator.userAgent||'', ios=/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  return ios&&!OPN_APP&&!(navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)) }catch(e){ return false } })();
const GEZIN_KOPPEL = (()=>{ try{
  const uitLink=GEZIN_SCHOON(new URLSearchParams(location.search).get('koppel'));
  if(uitLink&&GEZIN_IOS_SAFARI){
    // Koppellink geopend in Safari op de iPad: zonder manifest neemt iOS bij "Zet op beginscherm" dit adres (met de code) als startadres.
    // Zo koppelt de app op het beginscherm zichzelf bij de eerste keer openen. Als reserve bewaren we de code ook 7 dagen in een cookie.
    document.querySelectorAll('link[rel="manifest"]').forEach(l=>l.remove());
    document.cookie='opn-koppel='+uitLink+';max-age=604800;path=/;SameSite=Lax;Secure';
  }
  if(uitLink) return uitLink;
  const m=GEZIN_IOS_SAFARI?null:document.cookie.match(/(?:^|;\s*)opn-koppel=([A-Z0-9-]{8,12})/);
  return m?GEZIN_SCHOON(m[1]):'';
}catch(e){ return '' } })();
function gezinKoekjeWeg(){ try{ document.cookie='opn-koppel=;max-age=0;path=/;SameSite=Lax;Secure' }catch(e){} }
// opstart met een koppelcode (uit de link of het cookie): al gekoppeld → negeren; anders koppelen (op de iPad in Safari eerst naar het beginscherm)
function gezinOpstart(){
  if(!GEZIN_KOPPEL||!GEZIN.url) return false;
  if(S&&S.gezin&&S.id&&!gezinIsOntkoppeld()){ gezinKoekjeWeg(); if(opnNaKoppelen()) return true; try{ if(location.search) history.replaceState(null,'',location.pathname) }catch(e){} return false }
  go('gezinKoppel');
  if(!gezinEerstBeginscherm()) setTimeout(()=>{ if(scherm==='gezinKoppel'&&$('#gzCode')) gezinStart() },60);
  return true;
}
// Mag dit kind nu oefenen? De server stuurt bij elke opslag mee tot wanneer het abonnement loopt (inclusief coulance).
function gezinToegang(){ if(!S||!S.gezin) return true; const t=S.toegang; if(!t) return true; return t.ok!==false&&(!t.tot||Date.now()<t.tot) }
function gezinBlok(naam){ return S&&S.gezin&&!gezinToegang()&&!['gezinGesloten','account','welkom','inloggen','gezinKoppel','docentLogin'].includes(naam)?'gezinGesloten':naam }
// na elke opslag: de server meldt de stand van het abonnement
// de server kent dit apparaat niet meer: ontkoppeld door de ouder, of het account is verwijderd
function gezinIsOntkoppeld(){ return !!(S&&S.gezin&&S.toegang&&S.toegang.status==='ontkoppeld') }
function gezinOntkoppeld(){ if(!S||!S.gezin) return; S.toegang={ok:false,tot:0,status:'ontkoppeld'}; try{ localStorage.setItem(KEY,JSON.stringify(S)); localStorage.removeItem(OUTBOX) }catch(e){} syncStatus='lokaal'; syncTijd=0; syncFout=''; if(scherm!=='quiz') go('gezinGesloten') }
function gezinStand(t){ if(!S||!S.gezin||!t) return; const was=gezinToegang(); S.toegang={ok:!!t.ok,tot:t.tot||0,status:t.status||''}; try{ localStorage.setItem(KEY,JSON.stringify(S)) }catch(e){}
  if(was&&!gezinToegang()&&scherm!=='quiz') go('gezinGesloten'); else if(!was&&gezinToegang()&&scherm==='gezinGesloten') go(S.niv?'home':'instapIntro') }
// iPad/iPhone in de browser: de app op het beginscherm heeft een eigen geheugen, los van Safari.
// Daarom eerst op het beginscherm zetten en dan in die app koppelen, anders moet het twee keer.
function gezinEerstBeginscherm(){ try{ const a=apparaat(); return (a==='ios'||a==='ios-ander')&&!alsApp() }catch(e){ return false } }
function gezinBeginschermUitleg(){
  return `<div class="kaart" id="gzIos" style="border:2px solid var(--knop)"><h3 style="margin-top:0">📲 Zet ${esc(INST_APP)} op je beginscherm</h3>
   <ol class="inststappen"><li>Tik op het deel-icoon ${INST_DEEL} en kies <b>Zet op beginscherm</b> ${INST_PLUS}, daarna <b>Voeg toe</b>.</li>
   <li>Open ${esc(INST_APP)} vanaf het beginscherm. De app koppelt dan vanzelf. Je hoeft niets te typen.</li></ol>
   ${GEZIN_KOPPEL?`<p class="klein zacht">Vraagt de app toch om een code? Typ dan <b style="letter-spacing:1px">${esc(GEZIN_KOPPEL)}</b>. De code werkt 7 dagen, één keer.</p>`:''}</div>`;
}
async function gezinStart(){
  const code=$('#gzCode').value.trim();
  if(code.replace(/[^A-Za-z0-9]/g,'').length!==8){ melding('Een koppelcode heeft 8 tekens, bijvoorbeeld ABCD-EFGH.'); return }
  if(S&&S.id&&!S.gezin&&!S.demo&&!confirm('Op dit apparaat staat al een account van '+S.naam+'. Dat wordt vervangen door het account van je ouder. Doorgaan?')) return;
  const btn=$('#gzStart'); btn.disabled=true; btn.textContent='Bezig…';
  try{ const url=gezinUrl(), j=await api('koppel',{code},url);
    S=j.staat?Object.assign(nieuweStaat(),migreer(j.staat)):nieuweStaat();
    Object.assign(S,{id:j.id,code:j.code,naam:j.naam,klas:j.klas,srv:url,gezin:true,toegang:j.toegang?{ok:!!j.toegang.ok,tot:j.toegang.tot||0}:null});
    try{ localStorage.removeItem(SYNC_KEY); localStorage.removeItem(OUTBOX) }catch(e){}
    if(j.steun) steunVanServer(j.steun);
    bewaar(false); hulpstandToepassen(); gezinKoekjeWeg(); try{ history.replaceState(null,'',location.pathname) }catch(e){}
    if(opnNaKoppelen()) return;
    melding((j.staat?'Welkom terug, ':'Welkom, ')+esc(j.naam)+'!'); go(S.niv?'home':'instapIntro'); planSync(1500,true);
  }catch(e){ btn.disabled=false; btn.textContent='Koppelen'; if(navigator.onLine!==false) gezinKoekjeWeg(); melding(esc(e.message),6000) }
}
Object.assign(SCHERMEN,{
gezinKoppel(){
  return `<div class="wrap" style="max-width:600px"><div class="kaart">
   <span class="eyebrow" style="color:var(--knop)">Thuis met ouderaccount</span><h2 style="margin-top:6px">Koppel dit apparaat</h2>
   ${gezinEerstBeginscherm()?gezinBeginschermUitleg():''}
   <p>${gezinEerstBeginscherm()?'Liever gewoon hier in de browser oefenen? Dat kan ook: koppel dan hieronder.':GEZIN_KOPPEL?'Even geduld, we koppelen dit apparaat…':'Je ouder of verzorger maakt op op-niveau.nl een koppelcode voor jou. Vul die hier in.'}</p>
   <label class="label">Koppelcode</label><input type="text" id="gzCode" data-code="2" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD-EFGH" maxlength="30" style="font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase" onkeydown="if(event.key==='Enter')gezinStart()" value="${esc(GEZIN_KOPPEL)}">
   <div class="voet"><button class="knop vol${gezinEerstBeginscherm()?' zacht':''}" id="gzStart" onclick="gezinStart()">${gezinEerstBeginscherm()?'Toch hier in de browser koppelen':'Koppelen'}</button></div>
   <p class="klein zacht">Nog geen code? Je ouder maakt die op ${OPN_APP?'op-niveau.nl':`<a href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">op-niveau.nl</a>`}. Een code werkt één keer en 7 dagen lang.</p></div>
   <p class="mid"><a href="#" onclick="go('inloggen');return false">Terug</a></p></div>${VOET()}`;
},
gezinGesloten(){
  const st=(S&&S.toegang&&S.toegang.status)||'';
  if(st==='ontkoppeld') return `<div class="wrap" style="max-width:600px"><div class="kaart mid"><div class="groot">🔌</div>
   <h2 style="margin-top:0">Dit apparaat is niet meer gekoppeld</h2>
   <p>Je ouder of verzorger heeft dit apparaat losgekoppeld of het account gestopt. Wil je weer oefenen? Vraag je ouder om een nieuwe koppellink van op-niveau.nl en open die op dit apparaat.</p>
   <div class="voet" style="justify-content:center"><button class="knop" onclick="go('gezinKoppel')">Ik heb een nieuwe code</button></div></div></div>${VOET()}`;
  return `<div class="wrap" style="max-width:600px"><div class="kaart mid"><div class="groot">⏸️</div>
   <h2 style="margin-top:0">Even pauze</h2>
   <p>${st==='opgezegd'||st==='beeindigd'?'Het abonnement is gestopt.':'Het abonnement loopt op dit moment niet.'} Je voortgang is veilig bewaard. Vraag je ouder of verzorger om in te loggen op op-niveau.nl.</p>
   <div class="voet" style="justify-content:center"><button class="knop" onclick="sync().then(()=>{ if(gezinToegang()) go(S.niv?'home':'instapIntro'); else melding('Het abonnement loopt nog niet weer.') })">Opnieuw proberen</button>
   <a class="knop zacht" href="${esc(GEZIN.portaal)}" target="_blank" rel="noopener">Inloggen op op-niveau.nl</a></div></div></div>${VOET()}`;
},
});

// © 2026 Op Niveau · De app installeren: op de iPad (Safari: Zet op beginscherm), Chromebook, Android en computer.
// Zelfde bestand in Rekenen op Niveau en Taal op Niveau. Geen tracking: alleen een vlag op het apparaat.
const INST={prompt:null,klaar:false};
const INST_APP=(document.querySelector('meta[name="apple-mobile-web-app-title"]')||{}).content||document.title;
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); INST.prompt=e; if(typeof scherm!=='undefined'&&scherm==='installeren') go('installeren') });
window.addEventListener('appinstalled',()=>{ INST.prompt=null; INST.klaar=true; if(typeof scherm!=='undefined'&&scherm==='installeren') go('installeren') });
// Geopend vanuit de Google Play-app (Trusted Web Activity start met ?bron=play): onthouden op dit apparaat,
// zodat de app daar geen betaalscherm toont (Google Play staat betalen buiten Play om niet toe).
(function(){ try{ const b=new URLSearchParams(location.search).get('bron'); if(b==='play') localStorage.setItem('opniveau-bron','play'); if(b==='web') localStorage.removeItem('opniveau-bron') }catch(e){} })();
function inStoreApp(){ try{ return OPN_APP||localStorage.getItem('opniveau-bron')==='play'||/^android-app:\/\//.test(document.referrer) }catch(e){ return false } }
function alsApp(){ return OPN_APP||INST.klaar||inStoreApp()||navigator.standalone===true||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches) }
function apparaat(){
  const ua=navigator.userAgent||'';
  const ios=/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);   // iPadOS doet zich voor als Mac
  if(ios) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)?'ios-ander':'ios';
  if(/CrOS/.test(ua)) return 'chromebook';
  if(/Android/.test(ua)) return 'android';
  return 'computer';
}
async function installeerNu(){
  if(!INST.prompt) return go('installeren');
  INST.prompt.prompt(); const k=await INST.prompt.userChoice.catch(()=>({})); INST.prompt=null;
  if(k&&k.outcome==='accepted'){ INST.klaar=true; melding(INST_APP+' staat nu bij je apps.') }
  go('installeren');
}
// korte link voor het welkomstscherm, het pilotscherm en Account (niet tonen als de app al geïnstalleerd is)
function installLink(){
  if(alsApp()) return '';
  const a=apparaat(), w=a==='ios'||a==='ios-ander'?'op je iPad of iPhone':a==='chromebook'?'op je Chromebook':a==='android'?'op je tablet of telefoon':'op je apparaat';
  return `<p class="zacht mid klein" style="margin-top:22px">📲 <a href="#" onclick="go('installeren');return false">Zet ${esc(INST_APP)} als app ${w}</a></p>`;
}
const INST_DEEL=`<svg viewBox="0 0 24 24" width="22" height="22" aria-label="deel-icoon" style="vertical-align:-5px"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 11H6v9h12v-9h-2" fill="none" stroke="#0a84ff" stroke-width="2" stroke-linejoin="round"/></svg>`;
const INST_PLUS=`<svg viewBox="0 0 24 24" width="22" height="22" aria-label="plus-icoon" style="vertical-align:-5px"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const INST_STAPPEN={
  ios:['iPad of iPhone (Safari)',[
    `Open deze pagina in <b>Safari</b>.`,
    `Tik op het deel-icoon ${INST_DEEL} (op de iPad rechtsboven, op de iPhone onderin). Zie je het niet? Tik dan eerst op de drie puntjes ⋯ naast het adres.`,
    `Scroll omlaag en kies <b>Zet op beginscherm</b> ${INST_PLUS}.`,
    `Laat de naam staan en tik op <b>Voeg toe</b>. Het icoon van ${'{APP}'} staat nu tussen je apps en opent zonder adresbalk.`,
    `Open de app via het nieuwe icoon en koppel of log <b>daar</b> in, niet in Safari.`]],
  'ios-ander':['iPad of iPhone (Chrome, Edge of Firefox)',[
    `Tik op het deel-icoon ${INST_DEEL} in de adresbalk of in het menu.`,
    `Kies <b>Zet op beginscherm</b> ${INST_PLUS}. Staat het er niet tussen? Open de pagina dan in <b>Safari</b> en volg de stappen voor Safari.`,
    `Tik op <b>Voeg toe</b>. Open de app via het nieuwe icoon en koppel of log daar in.`]],
  chromebook:['Chromebook',[
    `Klik rechts in de adresbalk op het installeer-icoon (een scherm met een pijltje), of open het menu ⋮ en kies <b>Casten, opslaan en delen › Pagina installeren</b> (soms heet het <b>App installeren</b>).`,
    `Klik op <b>Installeren</b>. ${'{APP}'} staat nu in je lijst met apps en kun je vastzetten op de plank.`,
    `Lukt het niet? Op een Chromebook van school kan de beheerder installeren hebben uitgezet. Je kunt de app gewoon in Chrome gebruiken.`]],
  android:['Android-tablet of telefoon',[
    `Open deze pagina in <b>Chrome</b>.`,
    `Tik op het menu ⋮ rechtsboven en kies <b>App installeren</b> of <b>Toevoegen aan startscherm</b>.`,
    `Tik op <b>Installeren</b>. ${'{APP}'} staat nu tussen je apps.`]],
  computer:['Computer (Chrome of Edge)',[
    `Klik rechts in de adresbalk op het installeer-icoon, of open het menu en kies <b>App installeren</b> (Edge: <b>Apps › Deze site als app installeren</b>).`,
    `Klik op <b>Installeren</b>. Op een Mac met Safari: kies <b>Archief › Voeg toe aan Dock</b>.`]],
};
// uitlegfilmpje (zonder geluid) voor ouders: staat op rekenenopniveau.nl en wordt ook vanuit Taal gebruikt
const INST_FILM='https://rekenenopniveau.nl/demo/installeren-v4.mp4', INST_POSTER='https://rekenenopniveau.nl/demo/installeren-poster.jpg';
function INST_FILMBLOK(){ return `<details class="kaart instfilm"><summary><b>Bekijk het filmpje: zo zet u de app op uw apparaat</b> <span class="zacht">(2 min., zonder geluid)</span></summary><video controls playsinline preload="none" poster="${INST_POSTER}" style="width:100%;border-radius:10px;margin-top:12px;background:#0C1D48"><source src="${INST_FILM}" type="video/mp4">Uw browser kan dit filmpje niet afspelen.</video></details>` }
function instKaart(k,open){
  const [titel,stappen]=INST_STAPPEN[k];
  const lijst=`<ol class="inststappen">${stappen.map(s=>`<li>${s.split('{APP}').join(esc(INST_APP))}</li>`).join('')}</ol>`;
  return open?`<div class="kaart"><h2 style="margin-top:0">${titel}</h2>${lijst}</div>`:`<details class="kaart"><summary><b>${titel}</b></summary>${lijst}</details>`;
}
// de gratis app Op Niveau uit de App Store en Google Play (adressen in OP_NIVEAU_WINKELS, src/sociaal.js; leeg = niet tonen)
function instWinkel(){
  const w=typeof winkelKnoppen==='function'&&!alsApp()?winkelKnoppen():'';
  return w?`<div class="kaart"><h2 style="margin-top:0">De gratis app Op Niveau</h2><p>Op iPhone, iPad en Android kan het ook met de gratis app Op Niveau uit de App Store of Google Play. Daarin staan al je vakken bij elkaar.</p>${w}</div><h3 style="margin:22px 0 8px">Liever zonder app? Zet de website op je beginscherm</h3>`:'';
}
SCHERMEN.installeren=function(){
  const a=apparaat();
  const kop=alsApp()?`<div class="kaart"><h2 style="margin-top:0">✓ ${esc(INST_APP)} staat als app op dit apparaat</h2><p style="margin:0">Je kunt hem openen via het icoon tussen je apps. Je voortgang blijft gewoon bewaard.</p></div>`
    :INST.prompt?`<div class="kaart mid"><h2 style="margin-top:0">Installeren met één klik</h2><p>Dit apparaat kan ${esc(INST_APP)} direct installeren.</p><div class="voet" style="justify-content:center"><button class="knop" onclick="installeerNu()">Installeer ${esc(INST_APP)}</button></div></div>`
    :instKaart(a,true);
  const rest=Object.keys(INST_STAPPEN).filter(k=>k!==a||alsApp()||INST.prompt);
  return `<div class="wrap smal"><div class="top"><h1>Als app gebruiken</h1></div>
   ${instWinkel()}
   <p class="zacht">${instWinkel()?'':'Je hebt geen App Store of Play Store nodig. '}Zet ${esc(INST_APP)} op je beginscherm: dan opent hij met één tik, zonder adresbalk, en werkt hij ook als het internet even weg is.</p>
   ${alsApp()?'':INST_FILMBLOK()}${kop}<h3 style="margin:22px 0 8px">Ander apparaat?</h3>${rest.map(k=>instKaart(k,false)).join('')}
   <p class="zacht klein" style="margin-top:18px"><b>Let op bij de iPad en iPhone: eerst op het beginscherm zetten, dan pas koppelen.</b> De app op je beginscherm heeft een eigen geheugen, los van Safari. Koppel of log daarom in <b>in de app op je beginscherm</b>: met de QR-code of koppellink van je ouder (op-niveau.nl), je inlogcode van school, of je leerling-ID en herstelcode. Al in Safari gekoppeld? Maak dan op op-niveau.nl een nieuwe koppelcode en typ die in de app op het beginscherm. Je voortgang staat op de server en komt dan gewoon terug.</p></div>${VOET()}`;
};

// ===== Groep 3 t/m 6 (niveau 1–4): eerst tikken, dan grote cijfertoetsen, daarna gewoon typen =====
// Opbouw per leerdoel:  'tik'     – de eerste opgaven zijn meerkeuze (grote tegels om op te tikken)
//                       'toetsen' – open vraag met grote cijfertoetsen in beeld (typen mag ook)
//                       'typen'   – open vraag; de cijfertoetsen zijn met één tik terug te halen
// Daarnaast: automatisch voorlezen op niveau 1–2 (uit te zetten), vriendelijke feedback.
function invoerStap(ld){
  if(!ld||ld.niv>4||typeof S==='undefined'||!S||!S.ld) return 'typen';
  const x=S.ld[ld.id]||{n:0,b:0};
  if(x.n<3) return 'tik';
  if(x.n<12&&(x.b||0)<75) return 'toetsen';
  return 'typen';
}
const autoLezen = () => !!(S&&S.autoLees!==false);
function zetAutoLezen(aan){ S.autoLees=aan; bewaar(false); const b=$('#autoLeesKnop'); if(b){ b.textContent=aan?'🔊 Voorlezen: aan':'🔈 Voorlezen: uit'; b.classList.toggle('aan',aan) } if(!aan) try{ stopVoorlezen() }catch(e){} }

function cijferpadHtml(){
  const k=['1','2','3','4','5','6','7','8','9',',','0','⌫'];
  return `<div class="cijferpad" role="group" aria-label="Cijfertoetsen">${k.map(x=>`<button type="button" onclick="cijferTik('${x}')" ${x==='⌫'?'aria-label="Wissen" class="wis"':''}>${x}</button>`).join('')}</div>`;
}
function cijferTik(x){
  const i=$('#antw'); if(!i||Q.klaar) return;
  if(x==='⌫') i.value=i.value.slice(0,-1); else if(i.value.length<9) i.value+=x;
  i.dispatchEvent(new Event('input',{bubbles:true}));
}
function toonCijferpad(){ const r=$('#antw')&&$('#antw').closest('.reken'); if(r&&!$('.cijferpad')){ r.insertAdjacentHTML('afterend',cijferpadHtml()); const t=$('#padTerug'); if(t) t.remove() } }

const _naRenderJong=naRender;
naRender=function(){
  _naRenderJong();
  try{
    const it=Q&&Q.it; if(!it||it.niv>4) return;
    // knop om automatisch voorlezen aan/uit te zetten
    { const k=$('.qkop'); if(k&&!$('#tempoKnop')) k.insertAdjacentHTML('beforeend',`<button class="rmknop ${leesLangzaam()?'aan':''}" id="tempoKnop" onclick="zetLeesLangzaam(!leesLangzaam())" title="Voorlezen nog langzamer of gewoon">${leesLangzaam()?'🐢 Langzaam':'🐇 Gewoon tempo'}</button>`); }
    const kop=$('.qkop'); if(kop&&!$('#autoLeesKnop')) kop.insertAdjacentHTML('beforeend',`<button class="rmknop ${autoLezen()?'aan':''}" id="autoLeesKnop" onclick="zetAutoLezen(!autoLezen())">${autoLezen()?'🔊 Voorlezen: aan':'🔈 Voorlezen: uit'}</button>`);
    // cijfertoetsen bij open vragen
    if(['open','faded2','sab'].includes(it.vorm)&&$('#antw')){
      const stap=invoerStap(LD[it.ld]);
      if(stap==='typen') $('#antw').closest('.reken').insertAdjacentHTML('afterend','<button type="button" class="knop zacht klein" id="padTerug" onclick="toonCijferpad()">Cijfertoetsen tonen</button>');
      else toonCijferpad();
    }
    // niveau 1–2: de vraag wordt vanzelf voorgelezen
    if(it.niv<=2&&autoLezen()){ stopVoorlezen(); setTimeout(()=>{ try{ if(!bezigMetVoorlezen()) voorlezen() }catch(e){} },350) }
  }catch(e){ console.warn(e) }
};

// ===== Automatische kwaliteitscontrole van opgaven (itemanalyse per opgavesjabloon) =====
// Een opgavesjabloon = leerdoel + vraagvorm (bv. "V4.terugrekenen|mc"). Na elke opgave stuurt de app
// een klein event naar de Sheet: goed/fout, Zeker/Gok, tijd, overgeslagen, en of de leerling sterk is.
// Code.gs telt alles op en zet sjablonen die slecht werken op "Geblokkeerd" (bv. bijna iedereen fout,
// vaak overgeslagen, of sterke leerlingen maken hem vaker fout dan zwakke). De app haalt die lijst op
// en biedt geblokkeerde sjablonen niet meer aan; sjablonen die goed werken krijgen vaker een beurt.
const SJ_KEY='rekentrainer-sjablonen';
let SJ=(()=>{ try{ const x=JSON.parse(localStorage.getItem(SJ_KEY)||'null'); if(x&&x.blok) return x }catch(e){} return {blok:[],sterk:[],t:0} })();
const sjKey = (ld,vorm) => ld+'|'+vorm;
const sjGeblokkeerd = k => (SJ.blok.includes(k)&&!VRIJGEGEVEN.includes(k))||UITGEZET.includes(k);
// welke vormen mag maakItem kiezen? geblokkeerde eruit (behalve als er dan niets overblijft), sterke dubbel
function sjabloonFilter(ld,vs){
  const ok=vs.filter(v=>!sjGeblokkeerd(sjKey(ld.id,v))); const l=ok.length?ok:vs;
  return l.concat(l.filter(v=>SJ.sterk.includes(sjKey(ld.id,v))));
}
async function haalSjablonen(){
  if(!serverModus()||demoModus) return;
  if(Date.now()-(SJ.t||0)<6*36e5) return;          // hooguit eens per 6 uur
  try{ const j=await api('sjablonen',S&&S.gezin?{id:S.id,code:S.code}:{}); SJ={blok:j.blok||[],sterk:j.sterk||[],t:Date.now()}; localStorage.setItem(SJ_KEY,JSON.stringify(SJ)) }catch(e){ /* offline: laatste lijst blijft gelden */ }
}
// is de leerling sterk op dit onderdeel? (voor de discriminatie: maken sterke leerlingen hem vaker goed?)
const leerlingSterk = it => !!S&&(it.niv<(S.niv||1)||domB(it.niv,it.dom)>=DREMPEL);
function itemEvent(it,res,skip=false){
  if(!it||!S||['spiegel','herhaal','succes'].includes(it.bron)) return;   // gekozen op zwakte of sterkte: geen eerlijke meting
  const sec=Math.round((Date.now()-(Q&&Q.t0||Date.now()))/1000);
  event({t:'item',sj:sjKey(it.ld,it.vorm),ld:it.ld,vorm:it.vorm,niv:it.niv,soort:SES?SES.soort:'',goed:skip?null:!!res.goed,zeker:skip?null:res.zeker,skip:!!skip,sec:Math.min(sec,1800),sterk:leerlingSterk(it)});
}

// ===== Twijfelvragen: melden, uitzetten en vervangen (zie KWALITEIT.md, punt 5) =====
// 1. Onder de feedback staat "Klopt deze vraag niet?". Een melding gaat als event mee met de gewone opslag.
// 2. De server zet een vraag automatisch uit als twee of meer kinderen hem melden, en een opgavesjabloon als de
//    cijfers slecht zijn (bijna iedereen fout, vaak overgeslagen, sterke leerlingen fout). De app haalt die lijst op.
// 3. Elke maand komt er een rapport (kwaliteit/rapporten/ in de repo rekentrainer). Claude kijkt elke twijfelvraag na,
//    vervangt hem door een betere en zet hem tot die tijd hieronder vast uit.
// Sleutels: 'leerdoel|vorm' (een hele opgavesjabloon) of 'vq:…' (één vraag, zie vraagCode).
const UITGEZET = [
];
// door de maandcontrole nagekeken en in orde bevonden: niet meer automatisch uitzetten
const VRIJGEGEVEN = [
];
// vaste code per vraag: vraagtekst + goed antwoord (de vraagtekst alleen is vaak gelijk, bv. "Welke zin is goed?")
function vraagCode(it){
  const goed=it&&it.opties?((it.opties.find(o=>o.goed)||{}).t||''):(it&&it.antw!=null?it.antw:'');
  const t=String((it&&it.vraag||'')+'|'+goed).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
  let h=2166136261; for(let i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619) }
  return 'vq:'+(h>>>0).toString(36);
}
const GEMELD_KEY=SJ_KEY+'-gemeld';
let GEMELD=(()=>{ try{ return JSON.parse(localStorage.getItem(GEMELD_KEY)||'[]') }catch(e){ return [] } })();
function vraagUit(it){ const c=vraagCode(it); return !VRIJGEGEVEN.includes(c)&&(UITGEZET.includes(c)||SJ.blok.includes(c)||GEMELD.includes(c)) }
// maakItem: een uitgezette vraag niet tonen, maar een andere uit hetzelfde leerdoel
if(typeof maakItem==='function'){
  const maakItemOrigineel=maakItem;
  maakItem=function(ldId,opt={}){
    let it=maakItemOrigineel(ldId,opt);
    for(let i=1;i<=12&&vraagUit(it);i++) it=maakItemOrigineel(ldId,Object.assign({},opt,{seed:(opt.seed||it.seed||1)+i*7919}));
    return it;
  };
}
let MELD=null;
const MELD_REDENEN=[['antwoord','Het goede antwoord klopt niet'],['meer','Er zijn meer goede antwoorden'],['onduidelijk','De vraag is onduidelijk'],['taal','Er staat een taalfout in']];
function meldKnop(it,res){
  MELD=null; const fb=$('#qfb');
  if(!fb||!it||!S||!S.id||S.demo||demoModus||!serverModus()) return;
  MELD={it,res};
  fb.insertAdjacentHTML('beforeend',`<div id="meldVak" style="margin-top:10px"><button type="button" class="knop zacht klein" onclick="meldOpen()">Klopt deze vraag niet?</button></div>`);
}
function meldOpen(){
  const vak=$('#meldVak'); if(!vak||!MELD) return;
  vak.innerHTML=`<div class="kaart" style="padding:14px"><b>Wat klopt er niet?</b>
    ${MELD_REDENEN.map(([k,t],i)=>`<label style="display:block;margin-top:8px"><input type="radio" name="meldReden" value="${k}"${i?'':' checked'}> ${t}</label>`).join('')}
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="knop klein" onclick="meldStuur()">Versturen</button><button type="button" class="knop zacht klein" onclick="meldDicht()">Annuleren</button></div></div>`;
}
function meldDicht(){ const vak=$('#meldVak'); if(vak) vak.innerHTML=`<button type="button" class="knop zacht klein" onclick="meldOpen()">Klopt deze vraag niet?</button>` }
const meldTekst=(s,n)=>String(s==null?'':s).replace(/<svg[\s\S]*?<\/svg>/g,'[figuur]').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
function meldStuur(){
  if(!MELD) return; const {it,res}=MELD; const r=document.querySelector('input[name="meldReden"]:checked');
  const vc=vraagCode(it);
  event({t:'melding',vc,sj:sjKey(it.ld,it.vorm),ld:it.ld,vorm:it.vorm,niv:it.niv,reden:r?r.value:'antwoord',
    vraag:meldTekst(it.vraag,400),opties:it.opties?it.opties.map(o=>meldTekst(o.t,80)).join(' | ').slice(0,400):'',
    juist:meldTekst(res&&res.juist,120),gegeven:meldTekst(res&&res.gegeven,120),goed:!!(res&&res.goed)});
  if(!GEMELD.includes(vc)){ GEMELD.push(vc); try{ localStorage.setItem(GEMELD_KEY,JSON.stringify(GEMELD.slice(-200))) }catch(e){} }
  MELD=null; const vak=$('#meldVak'); if(vak) vak.innerHTML=`<p class="zacht klein">Dank je! We kijken deze vraag na. Jij krijgt hem niet meer.</p>`;
}

// ===== Gespreide herhaling, zichtbaar voor de leerling =====
// Een beheerst leerdoel komt terug na 2 dagen, 1 week, 2 weken, 1 maand en 2 maanden (uitbreidende intervallen).
// Goed bij een herhaalmoment: de volgende herhaling schuift verder op. Fout: terug naar 2 dagen (en de foutenbank in).
// De leerling ziet in een planning wat er vandaag, morgen en later terugkomt, en waarom.
const HERHAAL_DAGEN = [2,7,14,30,60];
const DAG = 864e5;
function onderhoudBij(it,res,x){
  if(it.trede!==3||it.bron==='spiegel'||it.bron==='instap') return;
  const nu=Date.now();
  if(it.bron==='onderhoud'){ x.h=res.goed?Math.min((x.h||0)+1,HERHAAL_DAGEN.length-1):0; x.hd=nu+HERHAAL_DAGEN[x.h]*DAG; x.hk=(x.hk||0)+1; return }
  if(x.b>=DREMPEL&&!x.hd){ x.h=0; x.hd=nu+HERHAAL_DAGEN[0]*DAG }
}
const onderhoudDue = () => Object.entries(S.ld).filter(([k,x])=>LD[k]&&x.hd&&x.hd<=Date.now()&&!(S.fb[k]&&!S.fb[k].opgelost)).sort((a,b)=>a[1].hd-b[1].hd);
const herhaalNu = () => fbDue().length+onderhoudDue().length;
// alle geplande herhalingen: foutenbank + onderhoud
function herhaalPlanning(){
  const nu=Date.now(), p=[];
  fbOpen().forEach(([k,f])=>p.push({k,soort:'fout',t:f.dueT||nu,f}));
  Object.entries(S.ld).forEach(([k,x])=>{ if(LD[k]&&x.hd&&!(S.fb[k]&&!S.fb[k].opgelost)) p.push({k,soort:'onderhoud',t:x.hd,x}) });
  return p.sort((a,b)=>a.t-b.t);
}
const dagStart = t => { const d=new Date(t); d.setHours(0,0,0,0); return d.getTime() };
const dagenTot = t => Math.round((dagStart(t)-dagStart(Date.now()))/DAG);
function wanneerTekst(t){
  const d=dagenTot(t);
  if(d<=0) return 'vandaag'; if(d===1) return 'morgen';
  if(d<7) return 'op '+new Date(t).toLocaleDateString('nl-NL',{weekday:'long'});
  return 'over '+d+' dagen ('+new Date(t).toLocaleDateString('nl-NL',{day:'numeric',month:'short'})+')';
}
function intervalLadder(h){ return `<span class="hladder" title="Herhaalstap ${h+1} van ${HERHAAL_DAGEN.length}">${HERHAAL_DAGEN.map((d,i)=>`<i class="${i<h?'af':i===h?'nu':''}">${d<7?d+'d':d<30?(d/7)+'w':(d/30)+'m'}</i>`).join('')}</span>` }
// regel onder de feedback: wanneer komt dit terug?
function herhaalInfo(it,res){
  if(SES&&SES.soort!=='oefen') return '';
  if(it.bron==='onderhoud'){ const x=ldS(it.ld);
    return `<p class="hinfo">📅 ${res.goed?`Goed onthouden! Volgende herhaling ${wanneerTekst(x.hd)}.`:`Weggezakt. Dat is normaal. Hij staat in je foutenbank en komt ${wanneerTekst(x.hd)} weer als herhaalmoment.`} ${intervalLadder(x.h||0)}</p>` }
  const f=S.fb[it.ld]; if(!f) return '';
  if(it.bron==='herhaal'&&f.opgelost) return `<p class="hinfo">🎉 Opgelost uit je foutenbank. ${ldS(it.ld).hd?`Hij komt ${wanneerTekst(ldS(it.ld).hd)} nog terug als herhaalmoment.`:''}</p>`;
  if(!f.opgelost&&!res.goed&&f.geparkeerd&&it.bron==='spiegel') return '';   // de noodremtekst staat al in de feedback
  if(!f.opgelost&&!res.goed) return `<p class="hinfo">📅 Deze komt terug in je foutenbank: nog in deze of de volgende ronde, daarna na 1 en 3 dagen.</p>`;
  if(it.bron==='herhaal'&&res.goed) return `<p class="hinfo">📅 ${f.rij}/${f.nodig} keer goed. Volgende keer: ${wanneerTekst(f.dueT)}.</p>`;
  return '';
}
function planningKaart(){
  const p=herhaalPlanning(); const v=p.filter(x=>dagenTot(x.t)<=0).length, m=p.filter(x=>dagenTot(x.t)===1).length, w=p.filter(x=>dagenTot(x.t)>1&&dagenTot(x.t)<7).length;
  return `<div class="kaart"><h3 class="kaartkop">Herhaalplanning</h3>
    <div class="hteller"><div><b>${v}</b><small>vandaag</small></div><div><b>${m}</b><small>morgen</small></div><div><b>${w}</b><small>deze week</small></div></div>
    ${p.length?'':'<p class="klein zacht">Nog niets gepland. Beheers je een onderdeel (80%), dan komt het na 2 dagen terug.</p>'}
    <div class="voet" style="margin-top:8px">${v?`<button class="knop klein" onclick="startOefen({modus:'herhaal'})">Herhaal nu (${Math.min(10,v)})</button>`:''}<button class="knop zacht klein" onclick="go('planning')">Bekijk planning</button></div></div>`;
}
SCHERMEN.planning=()=>{
  const p=herhaalPlanning(); const v=p.filter(x=>dagenTot(x.t)<=0).length;
  const dagen=Array.from({length:14},(_,i)=>{ const t=dagStart(Date.now())+i*DAG; const n=p.filter(x=>Math.max(0,dagenTot(x.t))===i).length;
    return `<div class="hdag ${i===0?'nu':''}"><small>${i===0?'vandaag':new Date(t).toLocaleDateString('nl-NL',{weekday:'short'})}</small><b>${new Date(t).getDate()}</b><span style="height:${n?Math.min(48,10+n*7):0}px" title="${n} herhalingen">${n||''}</span></div>` }).join('');
  const groep=(titel,f)=>{ const l=p.filter(x=>f(dagenTot(x.t))); if(!l.length) return '';
    return `<h3 class="kaartkop" style="margin-top:18px">${titel} <span class="zacht">(${l.length})</span></h3>${l.map(x=>{ const ld=LD[x.k];
      const info=x.soort==='fout'?`<span class="hsoort fout">Foutenbank</span> nog ${x.f.nodig-(x.f.rij||0)}× goed nodig`:`<span class="hsoort">Onderhoud</span> ${intervalLadder(x.x.h||0)}`;
      return `<div class="rij"><span class="hbol" style="background:${DOM[ld.dom].k}"></span><div style="flex:1"><b>${esc(ld.naam)}</b><br><small class="zacht">Niveau ${ld.niv} · ${esc(DOM[ld.dom].naam)} · ${wanneerTekst(x.t)}</small><div class="klein">${info}</div></div></div>` }).join('')}` };
  return `<section class="foto paginakop" style="${foto('fouten')};border-radius:0;min-height:210px"><div class="wrap" style="width:100%;padding-bottom:0"><span class="eyebrow" style="color:var(--acc)">Herhaalplanning</span><h1>Op tijd herhalen = langer onthouden</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>Wat je net geleerd hebt, zakt na een paar dagen weer weg. Daarom komt elk onderdeel dat je beheerst <b>op vaste momenten terug</b>. Heb je het goed, dan duurt het steeds langer tot de volgende keer:</p>
   <p class="mid">${intervalLadder(-1).replace('hladder','hladder groot')}</p>
   <p class="klein zacht">2 dagen → 1 week → 2 weken → 1 maand → 2 maanden. Is het weggezakt, dan begin je weer bij 2 dagen. Fouten uit je foutenbank komen sneller terug: dezelfde of volgende ronde, dan na 1 en 3 dagen.</p>
   <div class="hstrip">${dagen}</div>
   ${v?`<div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startOefen({modus:'herhaal'})">Herhaal nu (${Math.min(10,v)})</button></div>`:''}
   ${groep('Vandaag',d=>d<=0)}${groep('Morgen',d=>d===1)}${groep('Deze week',d=>d>1&&d<7)}${groep('Later',d=>d>=7)}
   ${p.length?'':'<p class="zacht">Er staat nog niets gepland. Oefen een onderdeel tot je het beheerst: dan verschijnt het hier.</p>'}
   </div></div>${VOET()}`;
};

// ===== Motivatie: progressiemeter "niveau omhoog", dagenteller en "dit kun je nu" na een ronde =====
// Geen weekdoel meer (keuze Sander): niets om te missen en niets dat terugvalt naar nul. Wel laten zien dat oefenen werkt.
// Rustig en volwassen: geen vlammetjes of puntenregen.
const OEFENDAG_SEC = 300;                  // een dag telt als oefendag vanaf 5 minuten oefenen
const dagSleutel = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const oefendag = d => ((S.dag||{})[dagSleutel(d)]||0)>=OEFENDAG_SEC;
// Dagenteller: alle dagen waarop je 5 minuten of meer oefende. Telt alleen op en gaat nooit terug naar nul.
const oefendagen = () => Object.values(S.dag||{}).filter(s=>s>=OEFENDAG_SEC).length;
// Progressiemeter: hoe ver je op weg bent in je niveau (gemiddelde van de domeinen, zelfde getal als op het startscherm).
function opWeg(n=S.niv){ if(!n) return 0; const l=DOMEINEN.map(d=>domB(n,d.id)); return Math.round(l.reduce((a,b)=>a+b,0)/l.length) }
const klaarVoorToets = (n=S.niv) => !!n && DOMEINEN.every(d=>domB(n,d.id)>=DREMPEL);
// Groei deze week: de stand bij het eerste bezoek van de week onthouden. Alleen vooruitgang wordt getoond, nooit een min.
function groeiWeek(){
  const w=weekId(), p=opWeg();
  if(!S.groei||S.groei.w!==w||S.groei.n!==S.niv) S.groei={w,n:S.niv,p};
  return Math.max(0,p-S.groei.p);
}
function groeiTekst(n,p,g){
  if(S.diplomas&&S.diplomas[n]&&n>=12) return 'Je hebt het hoogste niveau gehaald. Knap gedaan!';
  if(klaarVoorToets(n)) return `<b>Klaar voor de toets van Niveau ${n}.</b> Haal je hem, dan ga je naar Niveau ${n+1}.`;
  if(g>0) return `Deze week ben je <b>${g}% verder</b> gekomen.`;
  return 'Elke ronde brengt je een stukje verder.';
}
function weekKaart(){
  const n=S.niv, p=opWeg(n), g=groeiWeek(), od=oefendagen(), top=n>=12;
  const ma=new Date(); ma.setDate(ma.getDate()-((ma.getDay()+6)%7));
  const dagen=['ma','di','wo','do','vr','za','zo'].map((t,i)=>{ const d=new Date(ma); d.setDate(ma.getDate()+i); const vandaagIs=dagSleutel(d)===dagSleutel(new Date());
    return `<span class="wdag ${oefendag(d)?'ja':''} ${vandaagIs?'nu':''}" title="${oefendag(d)?'Geoefend':'Nog niet (of minder dan 5 minuten)'}">${t}</span>` }).join('');
  return `<div class="kaart weekkaart groeikaart"><h3 class="kaartkop">Jouw groei</h3>
    <p class="klein" style="margin:0 0 6px">${top?`Niveau ${n}`:`Op weg naar <b>Niveau ${n+1}</b>`}</p>
    <div class="groeimeter">${balk(p,klaarVoorToets(n)?'var(--goed)':'')}<b>${p}%</b></div>
    <p class="klein" style="margin:8px 0 0">${groeiTekst(n,p,g)}</p>
    <div class="wdagen">${dagen}</div>
    <p class="klein" style="margin:10px 0 0">${od?`Je hebt al <b>${od} oefendag${od===1?'':'en'}</b>.`:'Oefen 5 minuten en je eerste oefendag staat erop.'} Elke dag dat je 5 minuten oefent, telt erbij.</p></div>`;
}
// Na een ronde: welke leerdoelen kun je nu (net boven de 80%), en welke gingen flink vooruit.
function onthoudBegin(it){ if(SES&&SES.start&&SES.start.ld&&it&&it.ld&&!(it.ld in SES.start.ld)) SES.start.ld[it.ld]=Math.round(ldS(it.ld).b||0) }
function ditKunJeNuHtml(){
  if(!SES||!SES.start||!SES.start.ld) return '';
  const l=Object.entries(SES.start.ld).map(([k,v])=>({k,v,w:Math.round(ldS(k).b||0)})).filter(x=>LD[x.k]);
  const nu=l.filter(x=>x.v<DREMPEL&&x.w>=DREMPEL), beter=l.filter(x=>x.w<DREMPEL&&x.w-x.v>=10);
  const n=S.niv, p=opWeg(n), g=groeiWeek(), od=oefendagen();
  const regels=[];
  if(nu.length) regels.push(`<div class="ditkan"><span class="eyebrow">Dit kun je nu</span><ul>${nu.map(x=>`<li><b>${esc(LD[x.k].naam)}</b> <span class="zacht">${x.w}%</span></li>`).join('')}</ul></div>`);
  if(beter.length) regels.push(`<div class="ditkan"><span class="eyebrow">Flink vooruit</span><ul>${beter.slice(0,3).map(x=>`<li>${esc(LD[x.k].naam)} <span class="zacht">${x.v}% → ${x.w}%</span></li>`).join('')}</ul></div>`);
  regels.push(`<p class="klein zacht" style="margin:12px 0 0">${n<12?`Op weg naar Niveau ${n+1}: ${p}%`:`Niveau ${n}: ${p}%`}${g>0?` (deze week +${g}%)`:''} · ${od} oefendag${od===1?'':'en'}.</p>`);
  return `<div style="text-align:left;margin:16px 0">${regels.join('')}</div>`;
}

// ===== Instaptoets (plaatsing) en formatieve rekentoets per niveau =====
const VAST = it => { const l=LD[it.ld]; return l.opties?'mc':(l.antw?(Math.random()<.65?'open':(l.fouten?'mc':'open')):null) };

// Nooit drie meerkeuzevragen achter elkaar (afspraak voor alle vakken): de derde wordt een open vraag
// (jonge leerlingen krijgen daar grote cijfertoetsen bij).
function nietMcVormen(ld){ return ld.antw?['open']:[] }
function maakNietMc(ld,bron){ for(const vorm of nietMcVormen(ld)){ try{ const it=maakItem(ld.id,{trede:3,vorm,bron}); if(it.vorm!=='mc') return it }catch(e){} } return null }
function geenDrieMc(items,bron){
  for(let i=2;i<items.length;i++){ if(!(items[i].vorm==='mc'&&items[i-1].vorm==='mc'&&items[i-2].vorm==='mc')) continue;
    let n=maakNietMc(LD[items[i].ld],bron);
    if(!n){ for(const ld of shuffle(LDS.filter(l=>l.dom===items[i].dom&&l.niv===items[i].niv&&!l.kort))){ n=maakNietMc(ld,bron); if(n) break } }
    if(!n&&!items.some((x,k)=>k>i&&x.vorm!=='mc')){ for(const ld of shuffle(LDS.filter(l=>l.niv===items[i].niv&&!l.kort))){ n=maakNietMc(ld,bron); if(n) break } }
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
// antwoord met "Gok" telt half (de gokkans bij meerkeuze is 25%). Bij twijfel het lagere niveau: omhoog gaat vanzelf.
const INSTAP_N = 20;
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
  const sleutel=x=>[vraagTekstVan(x),x.antw,(x.opties||[]).filter(o=>o.goed).map(o=>o.t).join()].map(y=>String(y==null?'':y).replace(/<[^>]+>/g,'').trim()).join('|'), gehad=SES.vragen=SES.vragen||[];
  for(let poging=0;gehad.includes(sleutel(it))&&poging<25;poging++){ const x=poging<15?LD[it.ld]:l[Math.floor(Math.random()*l.length)]; try{ const n=maakItem(x.id,{trede:3,vorm:it.vorm,bron:'instap'}); if(n.vorm===it.vorm) it=n }catch(e){} }
  gehad.push(sleutel(it)); vormen.push(it.vorm); it.instapK=SES.k;
  SES.blok=[it]; SES.bi=0;
}
function startInstap(){
  let k=Math.max(nivMin(),Math.min(STARTNIVEAU_KLAS[S.klas]||5,nivMax())); if(k===nivMin()&&heeftBegin()) k=0;   // groep 3: begin bij de beginstof
  SES={soort:'instap',titel:'Instaptoets',k,startK:k,reeks:0,gebruikt:[],log:[],res:[],i:0,n:INSTAP_N,start:Date.now()};
  instapVraag(); volgendeItem();
}
const instapPunt = x => x.goed ? (x.zeker===false?.5:1) : 0;
function instapNiveau(log){
  const st={}; log.forEach(x=>{ st[x.niv]=st[x.niv]||[0,0]; st[x.niv][1]++; st[x.niv][0]+=instapPunt(x) });
  const ok=Object.keys(st).map(Number).filter(n=>st[n][1]>=3&&st[n][0]/st[n][1]>=.6);
  if(ok.length) return Math.max(...ok);
  // geen niveau met genoeg bewijs: het laagste niveau van de laatste 6 vragen (daar kwam de trap op uit)
  return Math.max(instapMin(),Math.min(...log.slice(-6).map(x=>x.niv)));
}
// Profiel per domein: op welk niveau zit de leerling in dit domein ongeveer? Hoogste niveau waarop dit domein
// een (zeker) goed antwoord had, maar nooit hoger dan het plaatsingsniveau; een fout op of onder het plaatsingsniveau
// zonder goed antwoord daarboven = één niveau lager. Met 5 vragen per domein is dit een indicatie, geen oordeel.
function instapProfiel(log,niv){
  const p={}; DOMEINEN.forEach(d=>{ const l=log.filter(x=>x.dom===d.id); if(!l.length){ p[d.id]=niv; return }
    const goedOp=l.filter(x=>x.goed&&x.zeker!==false).map(x=>x.niv); const foutOnder=l.filter(x=>!x.goed&&x.niv<=niv).map(x=>x.niv);
    let e=goedOp.length?Math.min(niv,Math.max(...goedOp)):niv-1;
    if(foutOnder.length&&!goedOp.some(g=>g>=Math.min(...foutOnder))) e=Math.min(e,Math.min(...foutOnder)-1);
    p[d.id]=Math.max(nivMin(),Math.min(niv,e)) });
  return p;
}
function instapAntwoord(res){
  const it=Q.it; SES.log.push({niv:it.instapK!=null?it.instapK:it.niv,dom:it.dom,ld:it.ld,goed:res.goed,zeker:res.zeker,it,res}); SES.res.push(res.goed); SES.i++;
  if(res.goed){ SES.reeks++; if(SES.reeks>=2&&SES.k<nivMax()){ SES.k++; SES.reeks=0 } }
  else { SES.reeks=0; if(SES.k>instapMin()) SES.k--; }
  if(SES.log.length>=INSTAP_N) return instapKlaar(instapNiveau(SES.log));
  instapVraag(); volgendeItem();
}
// Leer van je fouten: na de instaptoets kun je elke foute vraag openklikken (zo werkt het in alle vakken van Op Niveau).
function vraagTekstVan(it){ return it.vorm==='sab'?it.sab.intro:it.vorm==='koppel'?it.kvraag:it.vorm==='tik'?it.tik.vraag:it.vorm==='volgorde'?it.vvraag:it.vraag }
function foutenLijstHtml(fout){
  if(!fout.length) return '';
  return `<div class="foutenlijst"><h3>Leer van je fouten</h3><p class="zacht klein">Tik op een vraag. Je ziet dan het goede antwoord en waarom het zo is.</p>${fout.map((a,n)=>{ const it=a.it, d=DOM[it.dom]; return `<details class="kaart fout-open" style="--k:${d.k}"><summary><span class="foutnr">${n+1}</span>${esc(d.naam)} · ${esc(LD[it.ld].naam)}</summary>
   ${it.tekst?`<details><summary>Bekijk de tekst</summary><div class="leestekst">${it.tekst}</div></details>`:''}<div class="vraag">${vraagTekstVan(it)}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
   <div class="fb fout"><p>Jouw antwoord: <b>${esc(a.res.gegeven||'')}</b></p>${a.res.juist?`<p>Goed antwoord: <b>${esc(a.res.juist)}</b></p>`:''}${a.res.fb?`<p>${a.res.fb}</p>`:''}</div>
   <div class="anders"><span class="eyebrow" style="color:var(--knop)">Zo zit het</span>${uitwerkingHtml(it)||andersHtml(it)}</div></details>` }).join('')}</div>`;
}
function instapKlaar(niv){
  oefenActief=false; const begin=niv<nivMin(); niv=Math.max(nivMin(),niv);
  // goed beantwoorde leerdoelen hoeven niet met het uitgewerkte voorbeeld te beginnen
  SES.log.forEach(x=>{ const s=ldS(x.ld); if(x.goed&&s.tr===0) S.ld[x.ld]=Object.assign({},s,{b:Math.max(s.b,x.zeker===false?20:35),n:1,tr:x.zeker===false?2:3,l:Date.now(),u:Date.now()}) });
  const vorige=S.niv;
  S.niv=niv; S.max=Math.max(S.max||0,niv); S.rec=[]; S.recNiv=niv;
  S.plaatsing={niv,begin,tijd:Date.now(),vragen:SES.log.length,goed:SES.log.filter(x=>x.goed).length,profiel:instapProfiel(SES.log,niv)};
  DOMEINEN.forEach(d=>werkDomBij(niv,d.id));
  const perNiv={}; SES.log.forEach(x=>{ perNiv[x.niv]=perNiv[x.niv]||[0,0]; perNiv[x.niv][1]++; if(x.goed) perNiv[x.niv][0]++ });
  const perDom={}; DOMEINEN.forEach(d=>{ const l=SES.log.filter(x=>x.dom===d.id); perDom[d.id]=l.length?Math.round(100*l.filter(x=>x.goed).length/l.length):'' });
  event({t:'toets',soort:'Instaptoets',niveau:niv,profiel:S.plaatsing.profiel,poging:1,totaal:Math.round(100*S.plaatsing.goed/S.plaatsing.vragen),perDomein:perDom,geslaagd:true,duurMin:Math.round((Date.now()-SES.start)/60000)});
  badgesBijwerken(); bewaar();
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
  const n=p.niv, herk=toetsHerkDoms(n); const doms=herk||DOMEINEN.map(d=>d.id); const per=herk?8:6;
  return `<section class="foto paginakop" style="${foto('toets')};border-radius:0;min-height:240px"><div class="wrap" style="width:100%;padding-bottom:0"><button class="terug" onclick="go('home')">← Dashboard</button><span class="eyebrow" style="color:var(--acc);display:block;margin-top:10px">Formatieve rekentoets</span><h1>${herk?'Herkansing ':''}Niveau ${n}</h1></div></section>
   <div class="wrap smal"><div class="kaart">
   <p>${herk?`Je maakt alleen opgaven uit de domeinen die de vorige keer onder 80% bleven: <b>${doms.map(d=>DOM[d].naam).join(', ')}</b>.`:'Een gemengde toets over alle vier de domeinen, met open en gesloten vragen en minstens één Saboteur.'}</p>
   <ul class="lijst"><li>${doms.length*per} opgaven. Je krijgt pas na de toets te zien wat goed en fout was.</li><li>Gehaald als je per domein minstens 80% goed hebt. Zit je in een domein net onder die grens, dan krijg je daar 4 extra vragen. Met 70% van alle vragen in dat domein goed haal je het dan alsnog.${n<nivMax()?` Dan ga je door naar Niveau ${n+1}.`:''}</li><li>Rekenmachine alleen bij opgaven met 🧮. Pak kladpapier.</li></ul>
   <div class="voet"><button class="knop groot" onclick="startToets(${n})">Start de toets</button></div></div></div>`;
};
function startToets(n){
  const herk=toetsHerkDoms(n); const doms=herk||DOMEINEN.map(d=>d.id); const per=herk?8:6; const items=[];
  doms.forEach(d=>{ const lds=shuffle(toetsLds(n,d)); for(let i=0;i<per;i++){ const ld=lds[i%lds.length]; let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(it.vorm==='volgorde'||it.vorm==='v3'||DENKVORMEN.includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); items.push(it) } });
  // minstens 3 contextopgaven in rekentoetsstijl (als het niveau ze heeft)
  const ctxLds=shuffle(LDS.filter(l=>l.niv===n&&l.ctx&&!l.kort&&doms.includes(l.dom)));
  for(const ld of ctxLds){ if(items.filter(x=>LD[x.ld].ctx).length>=3) break; if(items.some(x=>x.ld===ld.id)) continue; const j=items.findIndex(x=>x.dom===ld.dom&&!LD[x.ld].ctx); if(j>=0){ let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(!['open','mc'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); items[j]=it } }
  if(!items.some(x=>x.vorm==='sab')){ const kan=items.map((x,i)=>i).filter(i=>LD[items[i].ld].sab); if(kan.length){ const i=kan[Math.floor(Math.random()*kan.length)]; items[i]=maakItem(items[i].ld,{trede:3,vorm:'sab',bron:'toets'}) } }
  SES={soort:'toets',titel:'Rekentoets Niveau '+n,niv:n,herk,items:geenDrieMc(shuffle(items),'toets'),antw:[],res:[],i:0,n:items.length,start:Date.now()};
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
    for(let i=0;i<TOETS_EXTRA;i++){ const ld=lds[i%lds.length]; let it=maakItem(ld.id,{trede:3,bron:'toets'}); if(!['open','mc','sab','tabel'].includes(it.vorm)) it=maakItem(ld.id,{trede:3,vorm:VAST(it),bron:'toets'}); extra.push(it) } });
  SES.items=SES.items.slice(0,SES.i).concat(geenDrieMc(SES.items.slice(SES.i).concat(shuffle(extra)),'toets')); SES.n=SES.items.length;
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
  if(!res.goed){ foutenbank(it,res); event({t:'fout',niveau:it.niv,domein:it.dom,leerdoel:it.ld,opgave:it.key,type:'Toets: '+(TREDE_LABEL[it.vorm]||it.vorm),trede:3,gegeven:res.gegeven,juist:res.juist,zeker:res.zeker,misc:misTag(res.fb)}) }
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
   ${fout?`<p>Je had ${fout} vragen fout. Bekijk ze nu: per vraag zie je de uitwerking en kies je zelf wat er misging.</p>`:''}
   <div class="voet" style="justify-content:center">${fout?`<button class="knop" onclick="SES.ri=0;toonReview()">Bekijk je fouten</button>`:`<button class="knop" onclick="go('home')">Naar dashboard</button>`}</div></div></div>`});
}
// na de toets: per foute vraag de uitwerking, zelf het fouttype kiezen, daarna 2 spiegelopgaven uit het zwakste onderdeel
function toonReview(){
  const fout=SES.antw.filter(a=>!a.res.goed); const a=fout[SES.ri]; if(!a) return naReview();
  const it=a.it; const d=DOM[it.dom];
  go('uitslag',{html:`<div class="wrap" id="qz"><div class="top"><h1>Fout ${SES.ri+1} van ${fout.length}</h1></div><div class="kaart" style="--k:${d.k}">
   <span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · ${esc(LD[it.ld].naam)}</span>
   <div class="vraag">${it.vorm==='sab'?it.sab.intro:it.vorm==='koppel'?it.kvraag:it.vraag}</div>${it.fig?`<div class="figuur">${it.fig}</div>`:''}
   <div class="fb fout"><p>Jouw antwoord: <b>${esc(a.res.gegeven)}</b>${a.res.zeker===true?' (zeker)':a.res.zeker===false?' (gok)':''}</p>${a.res.juist?`<p>Goed antwoord: <b>${esc(a.res.juist)}</b></p>`:''}${a.res.fb?`<p>${a.res.fb}</p>`:''}</div>
   <div class="anders"><span class="eyebrow" style="color:var(--knop)">Uitwerking (kijkwijzer)</span>${uitwerkingHtml(it)||andersHtml(it)}</div>
   <label class="label">Wat ging er mis? Kies zelf.</label><div class="segment breed">${['Rekenfout','Begripsfout','Leesfout','Te snel gewerkt'].map(f=>`<button onclick="kiesFouttype('${f}')">${f}</button>`).join('')}</div></div></div>`});
}
function kiesFouttype(f){
  const fout=SES.antw.filter(a=>!a.res.goed); const a=fout[SES.ri]; a.fouttype=f;
  event({t:'fout',eid:a.it.key+'-ft',niveau:a.it.niv,domein:a.it.dom,leerdoel:a.it.ld,opgave:a.it.key,type:'Fouttypering na toets',trede:3,gegeven:a.res.gegeven,juist:a.res.juist,zeker:a.res.zeker,fouttype:f});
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
  melding('Nu 2 gerichte opgaven uit je zwakste onderdeel.');
  toonItem(maakItem(ld.id,{trede:3,vorm:LD[ld.id].opties?'mc':'open',bron:'oefen'}));
}
// toets: na de laatste vraag naar de uitslag
const _volgendeItem=volgendeItem;
volgendeItem=function(){ if(SES&&SES.soort==='toets'&&SES.i>=SES.n) return eindeToets(); return _volgendeItem() };

// ===== Rekenfit: automatiseringsronde van 2 minuten (kale sommen, vlot en foutloos) =====
// Vlot hoofdrekenen (tafels, ×10, breuk–komma–procent) maakt werkgeheugen vrij voor de denkstappen.
const FIT_TIJD = 120;
const FIT_TYPES = [
  {niv:5,naam:'Tafels',gen:r=>{ const a=r.int(2,10),b=r.int(2,10); return r.ja()?[`${a} × ${b}`,a*b]:[`${a*b} : ${a}`,b] }},
  {niv:5,naam:'Plus en min tot 100',gen:r=>{ const a=r.int(11,89),b=r.int(5,99-a); return r.ja()?[`${a} + ${b}`,a+b]:[`${a+b} − ${b}`,a] }},
  {niv:6,naam:'Aanvullen',gen:r=>{ const t=r.pick([100,1000]),a=t===100?r.int(11,89):r.int(110,890); return [`${a} + … = ${t}`,t-a] }},
  {niv:6,naam:'× en : met 10, 100, 1000',gen:r=>{ const a=r.pick([3.5,0.7,12,4.25,0.06,45,2.8]),f=r.pick([10,100,1000]); return r.ja()?[`${nl(a)} × ${nl(f)}`,rondaf(a*f,4)]:[`${nl(a)} : ${nl(f)}`,rondaf(a/f,6)] }},
  {niv:6,naam:'Verdubbelen en halveren',gen:r=>{ const a=r.int(12,99)*r.pick([1,2]); return r.ja()?[`2 × ${a}`,2*a]:[`de helft van ${2*a}`,a] }},
  {niv:7,naam:'Breuk → kommagetal',gen:r=>{ const [t,n]=r.pick([[1,2],[1,4],[3,4],[1,5],[2,5],[1,8],[3,8],[1,10],[7,10],[1,20]]); return [`${t}/${n} als kommagetal`,rondaf(t/n,4)] }},
  {niv:7,naam:'Kommagetal → procent',gen:r=>{ const x=r.pick([0.5,0.25,0.75,0.1,0.05,0.2,0.125,0.6,0.08,1.2]); return [`${nl(x)} = … %`,rondaf(x*100,2)] }},
  {niv:7,naam:'Procent van',gen:r=>{ const p=r.pick([10,20,25,50,5,1]),a=r.pick([40,60,80,120,200,240,360,500]); return [`${p}% van ${a}`,rondaf(a*p/100,2)] }},
  {niv:8,naam:'Keer met kommagetallen',gen:r=>{ const a=r.pick([0.2,0.3,0.4,0.5,0.6,0.8,1.5]),b=r.int(2,12)*r.pick([1,10]); return [`${nl(a)} × ${b}`,rondaf(a*b,4)] }},
  {niv:9,naam:'Kwadraten en wortels',gen:r=>{ const a=r.int(2,15); return r.ja()?[`${a}²`,a*a]:[`√${a*a}`,a] }},
  {niv:9,naam:'Negatieve getallen',gen:r=>{ const a=r.int(-12,12),b=r.int(2,15); return r.ja()?[`${String(a).replace('-','−')} − ${b}`,a-b]:[`${String(a).replace('-','−')} + ${b}`,a+b] }},
  {niv:10,naam:'Groeifactor ↔ procent',gen:r=>{ const p=r.pick([2,3,5,8,10,15,20,25,40]); const op=r.ja(); return r.ja()?[`${p}% ${op?'erbij':'eraf'}: groeifactor`,rondaf(op?1+p/100:1-p/100,4)]:[`groeifactor ${nl(rondaf(op?1+p/100:1-p/100,4))}: … % ${op?'erbij':'eraf'}`,p] }},
  {niv:10,naam:'Machten van 10',gen:r=>{ const n=r.int(2,6); return r.ja()?[`10${SUP(n)} = …`,10**n]:[`${nl(10**n)} = 10 tot de macht …`,n] }}
];
let FIT=null;
function startFit(){
  const r=RNG(nieuweSeed()); const niv=Math.max(1,S.niv||1);
  const types=FIT_TYPES.filter(t=>t.niv<=niv&&t.niv>=niv-3||(niv<5&&t.niv<=5));
  FIT={r,types,start:Date.now(),goed:0,fout:[],n:0,som:null}; oefenActief=true;
  go('fit'); fitVolgende(); FIT.tik=setInterval(fitTik,250);
}
function fitVolgende(){ const t=FIT.r.pick(FIT.types); const [tekst,antw]=t.gen(FIT.r); FIT.som={tekst,antw,type:t.naam}; $('#fitSom').textContent=tekst; const i=$('#fitIn'); i.value=''; i.focus() }
function fitTik(){ const over=Math.max(0,FIT_TIJD-(Date.now()-FIT.start)/1000); const b=$('#fitBalk'); if(!b){ clearInterval(FIT.tik); return } b.style.width=(100*over/FIT_TIJD)+'%'; $('#fitTijd').textContent=Math.ceil(over)+' s'; if(over<=0) fitKlaar() }
function fitAntw(e){
  if(e&&e.key&&e.key!=='Enter') return; const x=parseGetal($('#fitIn').value); if(x===null||isNaN(x)) return;
  FIT.n++; laatsteTik=Date.now(); const ok=Math.abs(x-FIT.som.antw)<1e-6;
  if(ok) FIT.goed++; else FIT.fout.push(FIT.som);
  const f=$('#fitFb'); f.className='fitfb '+(ok?'g':'f'); f.textContent=ok?'Goed!':`Net niet: ${FIT.som.tekst} = ${nl(FIT.som.antw,6)}`;
  $('#fitScore').textContent=FIT.goed; fitVolgende();
}
function fitKlaar(){
  clearInterval(FIT.tik); oefenActief=false;
  const f=S.fit||{best:0,keer:0,hist:[]}; const nieuwRecord=FIT.goed>f.best;
  S.fit={best:Math.max(f.best,FIT.goed),keer:(f.keer||0)+1,hist:(f.hist||[]).concat([{t:Date.now(),g:FIT.goed,n:FIT.n}]).slice(-30),u:Date.now()};
  bewaar();
  const pct=FIT.n?Math.round(100*FIT.goed/FIT.n):0; const types={}; FIT.fout.forEach(x=>types[x.type]=(types[x.type]||0)+1);
  $('#app').innerHTML=`<div class="wrap smal"><div class="kaart mid"><span class="eyebrow" style="color:var(--knop)">Rekenfit</span>
    <div class="nivbadge">${FIT.goed}</div><h2 style="margin:6px 0">${nieuwRecord?'Nieuw record!':'sommen goed in 2 minuten'}</h2>
    <p class="zacht">${FIT.n} geprobeerd · ${pct}% goed · jouw record: ${S.fit.best}</p>
    ${FIT.fout.length?`<div style="text-align:left;max-width:420px;margin:14px auto"><b>Oefen deze nog even:</b><ul class="lijst">${FIT.fout.slice(0,8).map(x=>`<li>${esc(x.tekst)} = <b>${nl(x.antw,6)}</b></li>`).join('')}</ul>${Object.keys(types).length?`<p class="klein zacht">Meeste fouten bij: ${esc(Object.entries(types).sort((a,b)=>b[1]-a[1])[0][0])}</p>`:''}</div>`:'<p>Geen enkele fout. Knap!</p>'}
    <p class="klein">Tip: doe Rekenfit elke les als warming-up. Snel én foutloos rekenen geeft je hoofd ruimte voor de lastige stappen.</p>
    <div class="voet" style="justify-content:center"><button class="knop zacht" onclick="go('home')">Naar dashboard</button><button class="knop" onclick="startFit()">Nog een ronde</button></div></div></div>`;
}
SCHERMEN.fit=()=>`<div class="wrap smal" id="fitScherm"><div class="top"><button class="terug" onclick="clearInterval(FIT&&FIT.tik);go('home')">← Stoppen</button><h1>Rekenfit</h1><span class="chip">Goed: <b id="fitScore">0</b></span><span class="chip" id="fitTijd">120 s</span></div>
  <div class="fitbalk"><i id="fitBalk"></i></div>
  <div class="kaart mid fitkaart"><div class="fitsom" id="fitSom"></div>
  <input id="fitIn" class="fitin" inputmode="decimal" autocomplete="off" onkeydown="fitAntw(event)" aria-label="Antwoord">
  <div class="voet" style="justify-content:center"><button class="knop groot" onclick="fitAntw()">OK</button></div>
  <div id="fitFb" class="fitfb"></div></div>
  <p class="klein zacht mid">Uit je hoofd, zonder kladpapier. Typ je antwoord en druk op Enter of OK. Komma's mag je typen als komma.</p></div>`;

// ===== Eerst schatten, dan rekenen (bij rekenmachine-opgaven tijdens het oefenen) =====
// Bij een open opgave waarbij de rekenmachine mag, kiest de leerling eerst de juiste ordegrootte.
// Pas daarna gaan het antwoordvak en de rekenmachine open. Zo leert hij zijn uitkomst te controleren.
const eenCijfer = x => { if(!x) return 0; const o=10**Math.floor(Math.log10(Math.abs(x))); return Math.round(x/o)*o };
function schatActief(it){ const ld=LD[it.ld]; return !!(SES&&SES.soort==='oefen'&&it.vorm==='open'&&ld.rm&&!ld.toon&&Math.abs(it.antw)>=8&&it.bron!=='spiegel'&&(it.seed%3!==0)) }
function schatHtml(it){
  Q.schat=null;
  if(!schatActief(it)) return '';
  const g=eenCijfer(it.antw); const o=shuffle([[g,1],[g*10,0],[g/10,0]]);
  Q.schat={g,klaar:false};
  return `<div class="schat" id="schat"><b>Schat eerst:</b> ongeveer hoe groot wordt het antwoord?<div class="schatopties">${o.map(x=>`<button class="optie mini" onclick="kiesSchat(this,${x[1]})">± ${nl(x[0],6)}</button>`).join('')}</div><p class="klein zacht" id="schatfb">Rond de getallen af en reken uit je hoofd. Daarna mag je precies rekenen.</p></div>`;
}
function kiesSchat(el,ok){
  if(!Q.schat||Q.schat.klaar) return; Q.schat.klaar=true; Q.schat.ok=!!ok;
  $$('.schatopties .optie').forEach(b=>{ b.disabled=true }); el.classList.add(ok?'goed':'fout');
  $('#schatfb').innerHTML=ok?'Goede schatting. Reken het nu precies uit en kijk of je uitkomst daar dichtbij ligt.':`Het antwoord ligt rond de <b>${nl(Q.schat.g,6)}</b>. Gebruik die schatting straks om je uitkomst te controleren.`;
  const a=$('#antw'); if(a){ a.disabled=false; a.focus() }
}
function schatNaRender(){ if(Q&&Q.schat&&!Q.schat.klaar&&$('#schat')){ const a=$('#antw'); if(a){ a.disabled=true; let c=a; while(c.parentElement&&c.parentElement.id!=='qbody') c=c.parentElement; if(c.parentElement) c.parentElement.insertBefore($('#schat'),c) } } }
// controle achteraf: zit het antwoord er een factor 5 of meer naast?
function ordegrootteTip(it,res){
  if(it.vorm!=='open'&&it.vorm!=='faded2') return '';
  const juist=it.vorm==='open'?it.antw:it.stappen[it.leeg][1]; const x=parseGetal(String(res.gegeven).split(' ')[0]);
  if(!isFinite(x)||!x||!juist) return ''; const f=x/juist; if(f<5&&f>0.2) return '';
  const k=f>=5?Math.round(f):Math.round(1/f);
  return `<p class="schattip">🔎 <b>Controleer met een schatting:</b> jouw antwoord is ongeveer ${nl(k>=100?eenCijfer(k):k)} keer zo ${f>=5?'groot':'klein'} als het goede antwoord. Kan dat kloppen? Rond de getallen in de vraag af en reken het globaal na.</p>`;
}

// ===== Interactieve modellen: strook en getallenlijn die de leerling zelf bedient =====
// Modellen ondersteunen het denken (van concreet naar abstract). De leerling zet zelf het geheel neer,
// verdeelt de strook, kleurt delen in of verschuift een wijzer over een dubbele getallenlijn.
let MOD={tab:'strook',tot:'',n:4,aan:[],b0:0,e0:100,b1:0,e1:100,pos:.5};
function toonModel(){
  const el=$('#modelpaneel'); if(!el) return; el.hidden=!el.hidden; if(el.hidden) return;
  if(Q&&Q.modelVoor!==Q.it.key){ MOD=Object.assign(MOD,{tot:'',n:4,aan:[],b0:0,e0:100,b1:0,e1:100,pos:.5}); Q.modelVoor=Q.it.key }
  modelTeken(); el.scrollIntoView({behavior:'smooth',block:'nearest'});
}
const modelGetal = s => { const x=parseGetal(String(s||'')); return x===null||isNaN(x)?null:x };
function modelTeken(){
  const el=$('#modelpaneel'); if(!el) return;
  const tabs=`<div class="segment mtabs">${[['strook','Strook'],['lijn','Getallenlijn']].map(([k,t])=>`<button class="${MOD.tab===k?'kies':''}" onclick="MOD.tab='${k}';modelTeken()">${t}</button>`).join('')}</div>`;
  el.innerHTML=`<div class="mkop"><b>✏️ Model · denk het uit</b>${tabs}<button class="mdicht" onclick="$('#modelpaneel').hidden=true" aria-label="Sluiten">✕</button></div>${MOD.tab==='strook'?strookHtml():lijnHtml()}`;
  if(MOD.tab==='lijn') lijnKoppel();
}
// --- strook: geheel verdelen in gelijke delen en delen inkleuren ---
function strookHtml(){
  const n=MOD.n, k=MOD.aan.filter(i=>i<n).length, tot=modelGetal(MOD.tot);
  const deel=tot!==null?tot/n:null;
  const vakken=Array.from({length:n},(_,i)=>`<button class="svak ${MOD.aan.includes(i)?'aan':''}" onclick="strookTik(${i})" aria-label="Deel ${i+1}">${deel!==null&&n<=12?nl(rondaf(deel,3)):''}</button>`).join('');
  return `<div class="mrij"><label>Geheel (100%) <input class="minvul" value="${esc(MOD.tot)}" inputmode="decimal" placeholder="bv. 240" oninput="MOD.tot=this.value;strookUit()" onchange="modelTeken()"></label>
    <span class="stepper"><span>Delen</span><button onclick="MOD.n=Math.max(1,MOD.n-1);modelTeken()">−</button><b>${n}</b><button onclick="MOD.n=Math.min(20,MOD.n+1);modelTeken()">+</button></span></div>
   <div class="strook">${vakken}</div>
   <div class="strookschaal"><span>0%</span><span>50%</span><span>100%</span></div>
   <p class="muit" id="strookUit">${strookTekst()}</p>
   <p class="klein zacht">Tik op een deel om het in te kleuren. Vul het geheel in: dan zie je hoeveel 1 deel is.</p>`;
}
function strookTekst(){
  const n=MOD.n, k=MOD.aan.filter(i=>i<n).length, tot=modelGetal(MOD.tot);
  if(!k) return `1 deel = ${breuk(1,n)} = ${nl(rondaf(100/n,2))}%${tot!==null?` = <b>${nl(rondaf(tot/n,4))}</b>`:''}`;
  return `${k} van de ${n} delen = ${breuk(k,n)} = ${nl(rondaf(100*k/n,2))}%${tot!==null?` = <b>${nl(rondaf(tot*k/n,4))}</b>`:''}`;
}
function strookUit(){ const u=$('#strookUit'); if(u) u.innerHTML=strookTekst() }
function strookTik(i){ MOD.aan=MOD.aan.includes(i)?MOD.aan.filter(x=>x!==i):MOD.aan.concat([i]); modelTeken() }
// --- dubbele getallenlijn met verschuifbare wijzer ---
function lijnWaarden(){ const b0=modelGetal(MOD.b0)??0,e0=modelGetal(MOD.e0)??100,b1=modelGetal(MOD.b1)??0,e1=modelGetal(MOD.e1)??100; return {b0,e0,b1,e1,v0:b0+MOD.pos*(e0-b0),v1:b1+MOD.pos*(e1-b1)} }
function lijnHtml(){
  const w=lijnWaarden(); const st=[0,.25,.5,.75,1];
  const inv=(k,ph)=>`<input class="minvul kort" value="${esc(MOD[k])}" inputmode="decimal" placeholder="${ph}" oninput="MOD.${k}=this.value;lijnUit()">`;
  return `<div class="mrij"><span class="klein"><b>Boven</b> van ${inv('b0','0')} tot ${inv('e0','100')}</span><span class="klein"><b>Onder</b> van ${inv('b1','0')} tot ${inv('e1','100')}</span></div>
   <div class="glijn" id="glijn" role="slider" tabindex="0" aria-label="Wijzer" aria-valuenow="${Math.round(MOD.pos*100)}">
     <div class="glas boven">${st.map(s=>`<i style="left:${s*100}%"><span>${nl(rondaf(w.b0+s*(w.e0-w.b0),3))}</span></i>`).join('')}</div>
     <div class="glas onder">${st.map(s=>`<i style="left:${s*100}%"><span>${nl(rondaf(w.b1+s*(w.e1-w.b1),3))}</span></i>`).join('')}</div>
     <div class="gwijzer" id="gwijzer" style="left:${MOD.pos*100}%"><b id="gv0">${nl(rondaf(w.v0,3))}</b><b id="gv1">${nl(rondaf(w.v1,3))}</b></div>
   </div>
   <p class="muit" id="lijnUit">${lijnTekst()}</p>
   <p class="klein zacht">Sleep de wijzer (of gebruik ← →). Boven en onder horen bij elkaar: zet bijvoorbeeld boven het bedrag en onder 0 tot 100 procent.</p>`;
}
function lijnTekst(){ const w=lijnWaarden(); return `Bij de wijzer: boven <b>${nl(rondaf(w.v0,3))}</b> hoort onder <b>${nl(rondaf(w.v1,3))}</b> (${nl(rondaf(MOD.pos*100,1))}% van de lijn)` }
function lijnUit(){ const w=lijnWaarden(); const a=$('#gv0'),b=$('#gv1'),u=$('#lijnUit'),g=$('#gwijzer'); if(g) g.style.left=(MOD.pos*100)+'%'; if(a){ a.textContent=nl(rondaf(w.v0,3)); b.textContent=nl(rondaf(w.v1,3)) } if(u) u.innerHTML=lijnTekst();
  $$('.glas.boven span').forEach((s,i)=>s.textContent=nl(rondaf(w.b0+[0,.25,.5,.75,1][i]*(w.e0-w.b0),3))); $$('.glas.onder span').forEach((s,i)=>s.textContent=nl(rondaf(w.b1+[0,.25,.5,.75,1][i]*(w.e1-w.b1),3))) }
function lijnKoppel(){
  const l=$('#glijn'); if(!l) return; let sleep=false;
  const zet=e=>{ const r=l.getBoundingClientRect(); let p=(e.clientX-r.left)/r.width; p=Math.max(0,Math.min(1,p)); MOD.pos=Math.round(p*200)/200; lijnUit() };
  l.addEventListener('pointerdown',e=>{ sleep=true; l.setPointerCapture(e.pointerId); zet(e) });
  l.addEventListener('pointermove',e=>{ if(sleep) zet(e) });
  l.addEventListener('pointerup',()=>sleep=false);
  l.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ e.preventDefault(); MOD.pos=Math.max(0,Math.min(1,MOD.pos+(e.key==='ArrowRight'?.01:-.01))); lijnUit() } });
}

// ===== Schema bij verhaalsommen: eerst de gegevens ordenen, dan rekenen =====
// Bij een verhaalsom met een verhoudingsstructuur zet de leerling eerst de getallen uit de tekst
// in een verhoudingstabel (het schema). Het vraagteken is wat je zoekt. Pas daarna gaat het antwoordvak open.
function schemaActief(it){
  const ld=LD[it.ld];
  return !!(SES&&SES.soort==='oefen'&&it.vorm==='open'&&ld.tabel&&!ld.toon&&it.bron!=='spiegel'&&(it.seed%3===0||(ld.ctx&&!schatActief(it))));
}
function schemaHtml(it){ Q.schema=null; return schemaActief(it)?'<div class="schema" id="schema" hidden></div>':'' }
const tekstGetallen = t => (t.match(/\d+(?:\.\d{3})*(?:,\d+)?/g)||[]).map(s=>parseGetal(s)).filter(x=>x!==null&&isFinite(x));
function schemaNaRender(){
  const box=$('#schema'); if(!box||!Q) return;
  const it=Q.it, ld=LD[it.ld]; let t; try{ t=ld.tabel(it.v) }catch(e){ t=null }
  const kloon=$('#qbody').cloneNode(true); kloon.querySelectorAll('#schema,#schat,input,select').forEach(x=>x.remove());
  const getallen=tekstGetallen(kloon.textContent||'');
  const bekend=x=>typeof x==='number'&&getallen.some(g=>Math.abs(g-x)<1e-9);
  if(!t||!t.rijen||!t.kop){ box.remove(); return }
  let n=0;
  const cellen=t.rijen.map((c,ci)=>c.map((x,ri)=>{ if(t.leeg.some(l=>l[0]===ci&&l[1]===ri)) return {s:'?'}; if(bekend(x)||(x===100&&/procent|%/i.test(t.kop[ri]))){ n++; return {s:'in',x} } return {s:'tus'} }));
  if(n<2){ box.remove(); return }
  Q.schema={t,cellen,klaar:false};
  const cel=(c,ci,ri)=>c.s==='?'?'<td class="zoek">?</td>':c.s==='tus'?'<td class="leeg">…</td>':`<td><input class="schvak" data-r="${ri}" data-c="${ci}" inputmode="decimal" autocomplete="off" aria-label="${esc(t.kop[ri])}"></td>`;
  box.innerHTML=`<b>Denkstap · maak eerst een schema</b><p class="klein">Welke getallen uit de opgave horen bij elkaar? Zet ze in de ${ld.dom==='B'?'tabel':'verhoudingstabel'}.${t.kop.some(k=>/procent|%/i.test(k))?' Denk ook aan het geheel: dat is 100%.':''} Het <b>?</b> is wat je zoekt.</p>
    <div class="tabelwrap"><table class="vtab"><tbody>${t.kop.map((k,ri)=>`<tr><th>${esc(k)}</th>${cellen.map((c,ci)=>cel(c[ri],ci,ri)).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="voet" style="justify-content:flex-start;margin-top:8px"><button class="knop klein" onclick="schemaCheck()">Controleer schema</button></div><p class="klein" id="schemafb"></p>`;
  box.hidden=false;
  $$('.schvak',box).forEach(x=>x.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); e.stopImmediatePropagation(); schemaCheck() } }));
  const a=$('#antw'); if(a){ a.disabled=true; let c=a; while(c.parentElement&&c.parentElement.id!=='qbody') c=c.parentElement; if(c.parentElement&&c!==box) c.parentElement.insertBefore(box,c) }
}
function schemaCheck(){
  const sc=Q&&Q.schema; if(!sc||sc.klaar) return;
  const vakken=$$('#schema .schvak'); if(vakken.some(x=>!x.value.trim())){ melding('Vul eerst alle lege vakjes van het schema in.'); return }
  // per rij vergelijken; kolommen in een andere volgorde mag ook
  let ok=true;
  sc.t.kop.forEach((k,ri)=>{ const rij=vakken.filter(x=>+x.dataset.r===ri); const moet=rij.map(x=>sc.t.rijen[+x.dataset.c][ri]).sort((a,b)=>a-b);
    const is=rij.map(x=>parseGetal(x.value)).sort((a,b)=>a-b); const rijOk=moet.every((m,i)=>is[i]!==null&&Math.abs(is[i]-m)<1e-6);
    rij.forEach(x=>{ x.disabled=true; x.classList.add(rijOk?'goed':'fout'); if(!rijOk) x.value=nl(sc.t.rijen[+x.dataset.c][ri],6) }); if(!rijOk) ok=false });
  sc.klaar=true; sc.ok=ok;
  $('#schemafb').innerHTML=ok?'Goed geordend. Kijk nu: hoe kom je van een bekende kolom naar de kolom met het <b>?</b> '+(LD[Q.it.ld].dom==='B'?'Welk patroon of welke regel zie je?':'Wat je boven doet (× of :), doe je ook onder.')
    :'Niet helemaal: de juiste getallen staan nu in het schema. Lees de zin bij elk getal nog eens: waar hoort het bij? Reken daarna verder vanuit het schema.';
  $('#schema button').disabled=true;
  const a=$('#antw'); if(a){ a.disabled=false; a.focus() }
}

// ===== Misconcepties: elke fout krijgt een denkfout-categorie (over leerdoelen heen) =====
// De docent ziet per klas welke denkfouten het vaakst voorkomen, met een tip voor een korte instructie.
const MISCONCEPTIES = [
  {id:'geheel',naam:'Delen door het verkeerde geheel',re:/deel door de oude|deelde door|deel door het|niet door de nieuwe|niet door alle|verkeerde volgorde|omgekeerd|verkeerd om|van de meisjes|deelde oud/,
   tip:'Laat leerlingen bij elke procent- of verhoudingsvraag eerst opschrijven: "… van wat?" (het geheel = 100%). Oefen met een strook waarop het geheel staat.'},
  {id:'optellen',naam:'Percentages optellen of aftrekken in plaats van vermenigvuldigen',re:/telde de (kortingen|percentages)|percentages op|trok de percentages|procentpunt|niet zomaar aftrekken|niet optellen/,
   tip:'Werk met een voorbeeldbedrag van € 100 en laat elke stap apart uitrekenen. Vergelijk daarna met het vermenigvuldigen van groeifactoren.'},
  {id:'procentbedrag',naam:'Procent behandelen als bedrag',re:/procent is geen|percentage is geen|geen bedrag|trok \d+ euro af/,
   tip:'Laat leerlingen procenten altijd eerst omzetten naar een deel van het geheel (50% = de helft, 1% = : 100) voordat ze met euro’s rekenen.'},
  {id:'lineair',naam:'Lineair denken bij exponentiële groei',re:/rente op|over de rente|groeifactor|steeds hetzelfde|tot de macht|exponentieel|vermenigvuldigde met \d+\./,
   tip:'Zet lineair en exponentieel naast elkaar in één tabel (erbij vs. keer). Laat leerlingen de tabel 4 stappen doortrekken en het verschil benoemen.'},
  {id:'breuk',naam:'Breuken: teller, noemer en het geheel',re:/teller|noemer|breuk|1 deel|één deel/,
   tip:'Gebruik stroken en "eerst 1 deel uitrekenen (delen door de noemer), dan keer de teller". Laat leerlingen de breuk in woorden zeggen.'},
  {id:'eenheid',naam:'Eenheden en omrekenen',re:/eenheid|liter|cm³|m³|dm³|kilowatt|watt|seconde|minuten|per uur|km\/u|m\/s|1000 m|kg|gram|byte|bit|mb|gb/i,
   tip:'Gebruik consequent het eenhedentrapje en laat leerlingen de eenheid bij elke tussenstap opschrijven.'},
  {id:'komma',naam:'Komma en machten van 10',re:/komma|nullen|10 tot de macht|factor 10|plaatsen|exponent/,
   tip:'Oefen "komma verschuiven" op een plaatswaardekaart (D H T E , t h d). Laat leerlingen eerst schatten hoe groot de uitkomst wordt.'},
  {id:'stap',naam:'Stap vergeten (vast bedrag, korting, verzendkosten, ⅓, …)',re:/vergat|vergeet|vergeten|nog door|vermenigvuldig nog|trek er nog|nog omrekenen|nog met|niet vergeten/,
   tip:'Laat leerlingen voor ze gaan rekenen een stappenplan opschrijven (wat weet ik, wat zoek ik, welke stappen). Controleer na afloop: heb ik alle gegevens gebruikt?'},
  {id:'afronden',naam:'Afronden in een context',re:/afronden|naar boven|naar beneden|half bestand|niet vol|hele pakken|deel van een pak|rest/,
   tip:'Bespreek: wat betekent de rest hier? Moet iedereen mee (naar boven) of tellen alleen volle groepjes (naar beneden)?'},
  {id:'meetkunde',naam:'Oppervlakte en inhoud (straal/diameter, k² en k³)',re:/straal|diameter|oppervlakte|inhoud|kwadraten|schuine zijde|omtrek|drie richtingen|twee richtingen/,
   tip:'Laat figuren tekenen en de formule met woorden uitspreken. Bij vergroten: leg blokjes neer (2 × 2 × 2).'},
  {id:'volgorde',naam:'Rekenvolgorde en machten',re:/rekenvolgorde|keer gaat|vóór plus|vóór min|haakjes|eerst de macht|minteken/,
   tip:'Gebruik de volgorde haakjes → machten → × : → + − en laat leerlingen haakjes zetten om wat eerst moet.'},
  {id:'statistiek',naam:'Gemiddelde en statistiek',re:/gemiddeld|mediaan|kwartiel|weging|klassenmidden|spreidingsbreedte/,
   tip:'Laat leerlingen de data eerst ordenen (op volgorde, of als frequentietabel) en hardop zeggen wat elke maat betekent.'},
  {id:'tussen',naam:'Tussenantwoord of ander antwoord gegeven dan gevraagd',re:/^\s*dat is|^\s*dat zijn|de vraag is|de vraag gaat|alleen (de|het) |de vraag:/,
   tip:'Laat leerlingen de vraag aan het eind opnieuw lezen en het antwoord in een hele zin opschrijven ("Je betaalt …").'},
  {id:'bewerking',naam:'Verkeerde bewerking gekozen',re:/opgeteld|telde op|je telde|vermenigvuldigde|je deelde|in plaats van|afgetrokken|trok .* af|je deelt/,
   tip:'Laat leerlingen eerst een schets of verhoudingstabel maken en dan pas de bewerking kiezen. Vraag: wordt het antwoord groter of kleiner?'},
  {id:'tellen',naam:'Tel- en stapfouten',re:/tel de|tel opnieuw|tel het|hokje|stappen/,
   tip:'Laat leerlingen hun tussenstappen nummeren en controleren door terug te rekenen.'},
];
function misTag(fb){ const t=String(fb||'').replace(/<[^>]+>/g,' ').toLowerCase(); if(!t.trim()) return ''; const m=MISCONCEPTIES.find(x=>x.re.test(t)); return m?m.naam:'Overige denkfout' }
const misTip = naam => (MISCONCEPTIES.find(m=>m.naam===naam||ontsmet(m.naam)===naam)||{}).tip||'';

// Op Niveau · voorleesstem Aoede (Google Chirp 3 HD). Zelfde bestand in alle vakken: bij een wijziging overal bijwerken.
// De app stuurt alleen de tekst van een zin en de taal naar de server van Op Niveau (functie "stem"), nooit iets over het kind.
// De server neemt elke zin één keer op en geeft een vast geluidsbestand terug. Lukt dat niet (geen internet, dagrem vol, oude browser),
// dan leest de app die zin voor met de stem van het apparaat, zoals vroeger.
const AOEDE = { url: 'https://pgdnappzbdlukhtjpkhk.supabase.co/functions/v1/stem', uit: false, vol: false, urls: new Map(), el: null, beurt: 0, klaar: null, bezig: false };
function aoedeOntgrendel() {   // iPhone/iPad: geluid mag pas na een tik; tijdens de tik het audio-element even stil laten spelen
  try { if (AOEDE.el || typeof Audio === 'undefined') return; const a = new Audio(); AOEDE.el = a;
    a.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA'; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { }
}
function aoedeUrl(t, taal) {
  t = String(t).replace(/\s+/g, ' ').trim(); const k = taal + '|' + t;
  if (AOEDE.urls.has(k)) return AOEDE.urls.get(k);
  if (AOEDE.uit || AOEDE.vol || !t || t.length > 300 || !/[A-Za-zÀ-ÿ0-9]/.test(t) || typeof fetch !== 'function') return Promise.resolve(null);
  const p = new Promise(ok => {
    const stop = typeof AbortController === 'function' ? new AbortController() : null; const tijd = setTimeout(() => { try { stop && stop.abort(); } catch (e) { } AOEDE.urls.delete(k); ok(null); }, 12000);
    fetch(AOEDE.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ t, taal }), signal: stop ? stop.signal : undefined })
      .then(r => r.json()).then(j => { clearTimeout(tijd); if (j && j.ok && j.url) return ok(j.url); if (j && j.fout === 'vol') AOEDE.vol = true; AOEDE.urls.delete(k); ok(null); })
      .catch(() => { clearTimeout(tijd); AOEDE.urls.delete(k); ok(null); });
  });
  AOEDE.urls.set(k, p); return p;
}
function aoedeSpeel(url, tempo) {
  return new Promise(klaar => {
    let af = false; const k = x => { if (af) return; af = true; AOEDE.klaar = null; klaar(x); }; AOEDE.klaar = k;
    try { const a = AOEDE.el || (AOEDE.el = new Audio()); a.onended = () => k(true); a.onerror = () => k(false); a.src = url;
      try { a.preservesPitch = true; a.defaultPlaybackRate = tempo; a.playbackRate = tempo; } catch (e) { }
      const p = a.play(); if (p && p.catch) p.catch(() => k(false)); } catch (e) { k(false); }
  });
}
function aoedeApparaat(z, taal, tempo, stem) {   // één zin met de stem van het apparaat, wacht tot hij klaar is
  return new Promise(klaar => {
    if (typeof speechSynthesis === 'undefined') return klaar(false);
    let af = false; const k = x => { if (af) return; af = true; clearTimeout(t); AOEDE.klaar = null; klaar(x); }; AOEDE.klaar = k;
    const t = setTimeout(() => k(true), 4000 + z.length * 150);
    try { const u = new SpeechSynthesisUtterance(z); u.lang = stem ? stem.lang : (taal === 'en' ? 'en-GB' : 'nl-NL'); if (stem) u.voice = stem; u.rate = tempo; u.pitch = 1;
      u.onend = () => k(true); u.onerror = () => k(false); speechSynthesis.speak(u); } catch (e) { k(false); }
  });
}
// ----- meeloopbalk: loopt mee met de stem, zodat je ziet hoe ver het voorlezen is (Sander 10-12, zoals bij Engels) -----
// Staat er een .luisterbalk op het scherm, dan loopt die mee; anders verschijnt bovenaan het scherm een dun balkje.
// Voortgang = voorgelezen tekens / alle tekens; binnen een zin met de opname (currentTime/duration) of een schatting.
const ABALK = { aan: false, tot: 1, klaar: 0, zin: 0, frac: 0, start: 0, duur: 1, audio: false, raf: 0 };
function aoedeBalkEls() {
  if (typeof document === 'undefined' || !document.body) return [];
  let els = Array.from(document.querySelectorAll('.luisterbalk'));
  if (!els.length) { const b = document.createElement('div'); b.className = 'luisterbalk vast'; b.setAttribute('role', 'progressbar'); b.setAttribute('aria-label', 'Voorlezen');
    b.setAttribute('aria-valuemin', '0'); b.setAttribute('aria-valuemax', '100'); b.appendChild(document.createElement('span')); document.body.appendChild(b); els = [b]; }
  return els;
}
function aoedeBalkZet(p) { const w = Math.max(0, Math.min(1, p)); aoedeBalkEls().forEach(b => { b.classList.toggle('aan', ABALK.aan); const s = b.firstElementChild; if (s) s.style.width = (w * 100).toFixed(1) + '%'; b.setAttribute('aria-valuenow', String(Math.round(w * 100))); }); }
function aoedeBalkTik() {
  try { cancelAnimationFrame(ABALK.raf); } catch (e) { } if (!ABALK.aan) return;
  let f = ABALK.frac; const a = AOEDE.el;
  if (ABALK.audio && a && a.duration > 0 && isFinite(a.duration)) f = Math.min(1, a.currentTime / a.duration);
  else if (!ABALK.audio && ABALK.start) f = Math.min(.97, (Date.now() - ABALK.start) / ABALK.duur);
  ABALK.frac = f; aoedeBalkZet((ABALK.klaar + ABALK.zin * f) / ABALK.tot);
  try { ABALK.raf = requestAnimationFrame(aoedeBalkTik); } catch (e) { }
}
function aoedeBalkStart(tot) { Object.assign(ABALK, { aan: true, tot: Math.max(1, tot), klaar: 0, zin: 0, frac: 0, start: 0, audio: false }); aoedeBalkZet(0); aoedeBalkTik(); }
function aoedeBalkZin(len, audio, tempo) { Object.assign(ABALK, { zin: len, frac: 0, audio: !!audio, start: audio ? 0 : Date.now(), duur: Math.max(600, len * 75 / (tempo || 1)) }); }
function aoedeBalkZinKlaar() { ABALK.klaar += ABALK.zin; Object.assign(ABALK, { zin: 0, frac: 0, start: 0 }); }
function aoedeBalkStop(af) { try { cancelAnimationFrame(ABALK.raf); } catch (e) { } if (!ABALK.aan) return; if (af) aoedeBalkZet(1); ABALK.aan = false; setTimeout(() => { if (!ABALK.aan) aoedeBalkZet(af ? 1 : 0); }, af ? 600 : 0); }
const aoedeZinnen = t => String(t).replace(/([.!?])\s+/g, '$1\n').split('\n').map(z => z.trim()).filter(Boolean);
function aoedeStop() { AOEDE.beurt++; AOEDE.bezig = false; aoedeBalkStop(false); try { if (AOEDE.el) AOEDE.el.pause(); } catch (e) { } try { if (AOEDE.klaar) AOEDE.klaar(false); } catch (e) { } try { speechSynthesis.cancel(); } catch (e) { } }
// stukken: [{taal:'nl'|'en', t:'tekst'}]. o.tempo: tempo voor de apparaatstem; o.aoedeTempo: afspeeltempo van de opname; o.stem(taal): stem van het apparaat
async function aoedeLees(stukken, o = {}) {
  aoedeStop(); aoedeOntgrendel(); const beurt = AOEDE.beurt; AOEDE.bezig = true;
  const rij = []; stukken.forEach(x => aoedeZinnen(x.t).forEach(z => rij.push({ z, taal: x.taal || 'nl' })));
  rij.slice(0, 3).forEach(x => aoedeUrl(x.z, x.taal));   // alvast ophalen
  aoedeBalkStart(rij.reduce((n, x) => n + x.z.length, 0));
  for (let i = 0; i < rij.length; i++) {
    if (beurt !== AOEDE.beurt) return;
    if (rij[i + 3]) aoedeUrl(rij[i + 3].z, rij[i + 3].taal);
    const { z, taal } = rij[i]; let url = await aoedeUrl(z, taal);
    if (!url && !AOEDE.vol && beurt === AOEDE.beurt) url = await aoedeUrl(z, taal);   // een nieuwe zin opnemen duurt soms even: nog één keer proberen
    if (beurt !== AOEDE.beurt) return;
    aoedeBalkZin(z.length, !!url);
    if (url && await aoedeSpeel(url, o.aoedeTempo || 1)) { aoedeBalkZinKlaar(); continue; }
    if (url && beurt === AOEDE.beurt && await aoedeSpeel(url, o.aoedeTempo || 1)) { aoedeBalkZinKlaar(); continue; }   // afspelen geweigerd (bijv. nog geen tik gehad): nog één keer
    if (beurt !== AOEDE.beurt) return;
    aoedeBalkZin(z.length, false, o.tempo || 1);
    await aoedeApparaat(z, taal, o.tempo || 1, o.stem ? o.stem(taal) : null);
    aoedeBalkZinKlaar();
  }
  if (beurt === AOEDE.beurt) { AOEDE.bezig = false; aoedeBalkStop(true); }
}
// iPhone/iPad: geluid mag pas na een tik. Ontgrendel het audio-element bij de eerste tik op de pagina,
// zodat ook het vanzelf voorlezen bij de volgende vraag met Aoede gaat (en niet met de stem van het apparaat).
try { if (typeof document !== 'undefined') ['pointerdown', 'touchend', 'keydown'].forEach(e => document.addEventListener(e, aoedeOntgrendel, { capture: true, passive: true })); } catch (e) { }

// ===== Taalsteun: voorlezen en woordenlijst =====
// Rekenopgaven zijn vaak talig. Voorlezen (Nederlandse stem van het apparaat) en uitleg bij rekenwoorden
// helpen taalzwakke leerlingen en NT2-leerlingen, zonder het rekenwerk over te nemen.
const WOORDEN = {
  'procent':'Procent betekent "per honderd". 25% = 25 van de 100 = een kwart.',
  'procentpunt':'Het verschil tussen twee percentages. Van 40% naar 50% = 10 procentpunt.',
  'korting':'Het bedrag dat van de prijs af gaat.',
  'verbruik':'Hoeveel een apparaat of voertuig gebruikt, bijvoorbeeld hoeveel kilometer een scooter rijdt op 1 liter benzine.',
  'afronden':'Een getal vervangen door een rond getal dat er dichtbij ligt. € 3,95 afgerond op hele euro’s is € 4.',
  'voordeligst':'Het goedkoopst als je kijkt naar de prijs per stuk, per kilo of per liter.',
  'gemiddeld':'Wat je krijgt als je alles eerlijk verdeelt: alles optellen en delen door het aantal.',
  'kwh':'Kilowattuur: de eenheid voor stroomverbruik. 1000 watt die 1 uur aanstaat, is 1 kWh.',
  'btw':'Belasting die bij de prijs zit. In Nederland meestal 21% (of 9% op eten). De btw is een percentage van de prijs zónder btw.',
  'inclusief':'Met iets erbij inbegrepen. Inclusief btw = de btw zit al in de prijs.',
  'exclusief':'Zonder. Exclusief btw = de btw zit er nog niet in.',
  'rente':'Geld dat je krijgt (sparen) of betaalt (lenen), als percentage van het bedrag.',
  'groeifactor':'Het getal waarmee je elke periode vermenigvuldigt. 5% erbij = × 1,05. 5% eraf = × 0,95.',
  'indexcijfer':'Een getal dat een waarde vergelijkt met een basisjaar (dat is 100). Index 120 = 20% hoger.',
  'inflatie':'Het stijgen van de prijzen, in procenten per jaar.',
  'verhouding':'Hoe twee hoeveelheden bij elkaar horen, bijvoorbeeld 1 : 3.',
  'schaal':'Hoeveel keer kleiner een kaart of tekening is. Schaal 1 : 1000 = 1 cm op de kaart is 1000 cm in het echt.',
  'gemiddelde':'Alle getallen optellen en delen door het aantal getallen.',
  'mediaan':'Het middelste getal als je alle getallen op volgorde zet.',
  'kwartiel':'Getallen op volgorde in vier gelijke groepen. Q1 = de grens van het laagste kwart, Q3 = van het hoogste kwart.',
  'frequentie':'Hoe vaak iets voorkomt.',
  'omtrek':'De lengte van de rand rondom een figuur.',
  'oppervlakte':'Hoeveel ruimte een plat vlak inneemt, in m² of cm².',
  'inhoud':'Hoeveel er in een ruimte past, in m³, liter of cm³.',
  'straal':'De afstand van het midden van een cirkel tot de rand. De helft van de diameter.',
  'diameter':'De afstand dwars door het midden van een cirkel, van rand tot rand. Twee keer de straal.',
  'grondvlak':'Het vlak waarop een ruimtelijke figuur staat.',
  'schuine zijde':'De langste zijde van een rechthoekige driehoek, tegenover de rechte hoek.',
  'rechthoekig':'Met een hoek van precies 90 graden.',
  'evenredig':'Als het ene twee keer zo groot wordt, wordt het andere ook twee keer zo groot.',
  'lineair':'Er komt steeds hetzelfde bij (of af). De grafiek is een rechte lijn.',
  'exponentieel':'Het wordt steeds met hetzelfde getal vermenigvuldigd. Het gaat steeds sneller.',
  'halveringstijd':'De tijd waarin iets de helft kleiner wordt.',
  'formule':'Een rekenregel met letters, bijvoorbeeld K = 3 × u + 12.',
  'gelijkvormig':'Dezelfde vorm, maar groter of kleiner. Alle lengtes zijn met hetzelfde getal vermenigvuldigd.',
  'dichtheid':'Hoeveel gram 1 cm³ van een stof weegt.',
  'vermogen':'Hoeveel energie een apparaat per seconde gebruikt, in watt (W).',
  'kwh':'Kilowattuur: de energie die een apparaat van 1000 watt in 1 uur gebruikt.',
  'aanbetaling':'Het bedrag dat je meteen betaalt als je iets op afbetaling koopt.',
  'termijn':'Eén van de bedragen die je elke maand betaalt bij afbetalen.',
  'contant':'In één keer betalen.',
  'vastrecht':'Een vast bedrag dat je elke maand betaalt, hoeveel je ook gebruikt.',
  'netto':'Wat overblijft na aftrek (bijvoorbeeld na belasting of verpakking).',
  'bruto':'Het totaal, vóór aftrek.',
  'wisselkoers':'Hoeveel je van een andere munt krijgt voor 1 euro.',
  'gemiddelde snelheid':'Totale afstand gedeeld door totale tijd.',
  'snijverlies':'Het stuk materiaal dat je weggooit bij het op maat maken.',
  'kwartielafstand':'Q3 − Q1: hoe ver het middelste deel van de getallen uit elkaar ligt.',
  'spreidingsbreedte':'Grootste getal − kleinste getal.',
  'klassenmidden':'Het getal precies in het midden van een klasse, bijvoorbeeld 15 bij 10 – < 20.'
};
const WOORD_RE = new RegExp('\\b('+Object.keys(WOORDEN).sort((a,b)=>b.length-a.length).map(w=>w.replace(/ /g,'\\s')).join('|')+')\\b','i');
function woordenMarkeren(root){
  if(!root) return; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!n.parentElement.closest('button,abbr,.term,svg,input,select,textarea,script')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
  const nodes=[]; while(w.nextNode()) nodes.push(w.currentNode);
  const gehad=new Set();
  nodes.forEach(n=>{ const m=n.nodeValue.match(WOORD_RE); if(!m) return; const k=m[1].toLowerCase().replace(/\s+/g,' '); if(gehad.has(k)||!WOORDEN[k]) return; gehad.add(k);
    const r=document.createRange(); r.setStart(n,m.index); r.setEnd(n,m.index+m[1].length);
    const s=document.createElement('button'); s.type='button'; s.className='term'; s.textContent=m[1]; s.title=WOORDEN[k]; s.onclick=e=>{ e.preventDefault(); toonWoord(k) }; r.deleteContents(); r.insertNode(s) });
}
function toonWoord(k){ melding(`<b>${esc(k)}</b>: ${esc(WOORDEN[k])}`) }
// voorlezen: met de stem Aoede (Google, via de server van Op Niveau, zie aoede.js), anders met de Nederlandse stem van het apparaat.
// Alleen de opgavetekst gaat naar de server, nooit gegevens van de leerling. Elke zin wordt maar één keer opgenomen.
let STEM={uit:false,audio:null,bezig:false,actief:(()=>{ try{ return localStorage.getItem('ron-stem-actief')==='1' }catch(e){ return false } })()};
function voorleesTekst(){
  const el=document.querySelector('#qbody'); if(!el) return '';
  const kloon=el.cloneNode(true); kloon.querySelectorAll('svg,input,select,.schat,.schema,#modelpaneel,.cijferpad,#padTerug,.l').forEach(x=>x.remove());
  kloon.querySelectorAll('.optie,.sabstap,li').forEach(o=>{ o.textContent=' '+o.textContent.trim().replace(/[.?!]?$/,'. ') }); kloon.querySelectorAll('p,div,h2,h3').forEach(e=>e.append(' '));
  return kloon.textContent.replace(/(\bschaal\s+)(\d[\d .]*?) : (\d[\d .]*\d|\d)/gi,'$1$2 op $3').replace(/×/g,' keer ').replace(/ : /g,' gedeeld door ').replace(/−/g,' min ').replace(/€\s?/g,'euro ').replace(/%/g,' procent').replace(/²/g,' kwadraat').replace(/³/g,' kubiek').replace(/≈/g,' ongeveer ').replace(/\s+/g,' ').trim();
}
function stopVoorlezen(){ try{ aoedeStop() }catch(e){} try{ if(STEM.audio){ STEM.audio.pause(); STEM.audio=null } }catch(e){} try{ speechSynthesis.cancel() }catch(e){} STEM.bezig=false }
const bezigMetVoorlezen=()=>STEM.bezig||AOEDE.bezig||!!(window.speechSynthesis&&speechSynthesis.speaking);
function voorlezen(){
  if(bezigMetVoorlezen()){ stopVoorlezen(); return }
  const t=voorleesTekst(); if(!t) return;
  // stem Aoede (aoede.js); zinnen die niet lukken leest het apparaat voor
  aoedeLees([{taal:'nl',t}],{tempo:leesTempo(),aoedeTempo:roosTempo(),stem:()=>_stem||besteStem()});
}
const STEM_SLEUTEL='ron-stem';
// ----- stem van het apparaat: altijd een Nederlandse (nl-NL) stem, rustig tempo -----
// Veel apparaten hebben ook een Vlaamse stem (nl-BE, bv. "Ellen" op iPad/Mac, "Arnaud"/"Dena" in Edge). Die kwam vaak als eerste
// uit de lijst. We geven daarom elke stem punten en kiezen de beste uit Nederland. Chrome laadt de stemmen pas na een moment in.
const STEM_VL=/belg|vlaams|flemish|ellen|arnaud|dena\b/i;
const STEM_GEK=/\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
function stemScore(v){
  const lang=String(v.lang||'').replace('_','-').toLowerCase(), naam=String(v.name||'');
  if(!/^nl/.test(lang)&&!/dutch|nederlands/i.test(naam)) return -1;
  if(STEM_GEK.test(naam)) return -1;   // zing- en grapstemmen van de Mac (Bells, Organ, Cellos...): klinken als muziek, nooit kiezen
  let p=10;
  if(lang==='nl-nl') p+=100; else if(lang!=='nl-be') p+=40;
  if(lang==='nl-be'||STEM_VL.test(naam)) p-=8;     // Vlaams: alleen als er niets anders is
  if(/natural|online|neural|premium|enhanced|verbeterd/i.test(naam)) p+=25;     // Edge/Safari: de mooiere stemmen
  if(/google/i.test(naam)) p+=20;                                               // Chrome en Chromebook: "Google Nederlands"
  if(/xander|claire|fenna|colette|maarten|laura|frank|hanna|ruben/i.test(naam)) p+=8;
  return p;
}
let _stem=null, _stemGezocht=false;
function besteStem(){
  if(!('speechSynthesis' in window)) return null;
  const lijst=speechSynthesis.getVoices()||[]; if(!lijst.length) return null;
  let beste=null, top=-1; lijst.forEach(v=>{ const p=stemScore(v); if(p>top){ top=p; beste=v } });
  _stemGezocht=true; _stem=top>=0?beste:null; return _stem;
}
function stemmenKlaar(){
  return new Promise(ok=>{
    if(!('speechSynthesis' in window)) return ok(null);
    if(speechSynthesis.getVoices().length) return ok(besteStem());
    let klaar=false; const af=()=>{ if(klaar) return; klaar=true; ok(besteStem()) };
    try{ speechSynthesis.addEventListener('voiceschanged',af,{once:true}) }catch(e){}
    setTimeout(af,1200);
  });
}
try{ if('speechSynthesis' in window){ speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged',()=>{ _stem=null; besteStem() }) } }catch(e){}
// tempo: groep 3–4 (niveau 1–2) het rustigst, daarna iets sneller. Met de knop 🐢 kan het nog langzamer.
const leesLangzaam=()=>{ try{ if(typeof S!=='undefined'&&S&&S.leesLangzaam!==undefined) return !!S.leesLangzaam; return localStorage.getItem(STEM_SLEUTEL+'-langzaam')==='1' }catch(e){ return false } };
function zetLeesLangzaam(aan){
  try{ if(typeof S!=='undefined'&&S){ S.leesLangzaam=aan; bewaar(false) } }catch(e){}
  try{ localStorage.setItem(STEM_SLEUTEL+'-langzaam',aan?'1':'0') }catch(e){}
  const b=document.getElementById('tempoKnop'); if(b){ b.textContent=aan?'🐢 Langzaam':'🐇 Gewoon tempo'; b.classList.toggle('aan',aan) }
  if(bezigMetVoorlezen()){ stopVoorlezen(); setTimeout(()=>{ try{ voorlezen() }catch(e){} },150) }
}
function leesNiveau(){ try{ if(typeof Q!=='undefined'&&Q&&Q.it&&Q.it.niv) return Q.it.niv; if(typeof S!=='undefined'&&S&&S.niv) return S.niv }catch(e){} return 6 }
function leesTempo(){ const n=leesNiveau(); const t=n<=2?.75:n<=4?.85:.95; return leesLangzaam()?Math.round(t*.8*100)/100:t }
// ElevenLabs-stem: dezelfde verhouding, maar die stem praat van zichzelf al rustiger
const roosTempo=()=>Math.max(.7,Math.min(1,leesTempo()+.1));
function zinnen(t){ return String(t).replace(/([.!?])\s+/g,'$1\n').split('\n').map(z=>z.trim()).filter(Boolean) }   // alleen bij punt + spatie: 1.000 blijft heel
function apparaatStem(t,tempo){
  if(!('speechSynthesis' in window)){ melding('Voorlezen werkt niet in deze browser.'); return }
  const s=window.speechSynthesis; s.cancel();
  const r=tempo||leesTempo();
  STEM.bezig=true;
  stemmenKlaar().then(stem=>{
    if(!STEM.bezig) return;   // intussen gestopt
    STEM.bezig=false;
    // zin voor zin: geeft een korte rustpauze en voorkomt dat Chrome lange teksten halverwege afbreekt
    zinnen(t).forEach(z=>{ const u=new SpeechSynthesisUtterance(z); u.lang=stem?stem.lang:'nl-NL'; if(stem) try{ u.voice=stem }catch(e){} u.rate=r; u.pitch=1; s.speak(u) });
  });
}
async function stemSleutel(t){ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('roos|'+t)); return [...new Uint8Array(b)].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('') }
async function stemRoos(t){
  if(STEM.uit||!serverModus()||t.length>400||!window.crypto||!crypto.subtle) return false;
  try{
    const k=await stemSleutel(t), url='https://stem.rekenen-op-niveau.local/'+k; let blob=null, cache=null;
    try{ cache=await caches.open('ron-stem'); const hit=await cache.match(url); if(hit) blob=await hit.blob() }catch(e){}
    if(!blob){
      const j=await fetch(serverUrl(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({actie:'tts',tekst:t,id:S&&S.id,code:S&&S.code})}).then(r=>r.json());
      if(!j.ok||!j.audio){ if(j.uit||j.op||/Onbekende actie/i.test(j.fout||'')){ STEM.uit=true; if(j.uit){ STEM.actief=false; try{ localStorage.removeItem('ron-stem-actief') }catch(e){} } } return false }
      const bin=atob(j.audio), u8=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u8[i]=bin.charCodeAt(i);
      blob=new Blob([u8],{type:j.mime||'audio/mpeg'});
      try{ if(cache) await cache.put(url,new Response(blob.slice(0),{headers:{'Content-Type':blob.type}})) }catch(e){}
    }
    if(!STEM.bezig) return true;   // intussen gestopt
    const a=new Audio(URL.createObjectURL(blob)); STEM.audio=a; try{ a.preservesPitch=true; a.playbackRate=roosTempo() }catch(e){} a.onended=()=>{ STEM.bezig=false; STEM.audio=null };
    await a.play(); if(!STEM.actief){ STEM.actief=true; try{ localStorage.setItem('ron-stem-actief','1') }catch(e){} } return true;
  }catch(e){ return false }
}
// ----- docent: voorleesstem aan/uit en verbruik -----
async function docStem(aan){
  if(DOC.data&&DOC.data.lokaal){ melding('Dit werkt alleen met de server.'); return }
  try{ DOC.stem=await api('steminstelling',Object.assign({docentcode:DOC.code},aan===undefined?{}:{aan})); if(aan!==undefined){ STEM.uit=!aan } go('docentStem') }
  catch(e){ melding(/Onbekende actie/i.test(e.message)?'Implementeer eerst de nieuwe versie van Code.gs.':esc(e.message)) }
}
SCHERMEN.docentStem=function(){
  const s=DOC.stem||{}; const pct=s.max?Math.round(100*s.gebruikt/s.max):0;
  return `<div class="wrap smal"><div class="top"><h1>Voorleesstem</h1><button class="knop zacht klein" onclick="go('docent')">← Terug</button></div><div class="kaart">
   <p style="margin-top:0">Status: <b>${!s.ingesteld?'nog niet ingesteld':s.aan?'aan (stem van ElevenLabs)':'uit (stem van het apparaat)'}</b></p>
   ${s.ingesteld?`<p>Verbruik deze maand: <b>${s.gebruikt} van ${s.max}</b> tekens (${pct}%).</p>${balk(pct,'var(--knop)')}<p class="zacht klein">Is het maximum bereikt, dan leest de app voor met de stem van het apparaat. Een zin die al eens is voorgelezen, kost op hetzelfde apparaat geen tekens meer.</p>`:
   `<p class="zacht">Vul in Apps Script bij Projectinstellingen › Scripteigenschappen <b>ELEVENLABS_KEY</b> en <b>ELEVENLABS_VOICE</b> in en implementeer opnieuw.</p>`}
   ${s.fout?`<p class="zacht klein">Laatste melding van ElevenLabs: ${esc(s.fout)}</p>`:''}
   <div class="voet" style="justify-content:flex-start">${s.ingesteld?(s.aan?`<button class="knop zacht" onclick="docStem(false)">Stem uitzetten</button>`:`<button class="knop" onclick="docStem(true)">Stem aanzetten</button>`):''}<button class="knop zacht" onclick="docStem()">Vernieuwen</button></div></div></div>`;
};

// ===== Rekenmachine (alleen bij opgaven waar die in de rekentoets ook mag) =====
let RM={uit:'',hist:''};
function toonRekenmachine(){
  if(!Q||!Q.it.rm) return; Q.it.rmGebruikt=true;
  const el=$('#rekenmachine'); el.hidden=!el.hidden; if(el.hidden) return;
  const t=['C','(',')','÷','7','8','9','×','4','5','6','−','1','2','3','+','0',',','%','='];
  el.innerHTML=`<div class="rm"><div class="rmkop"><b>🧮 Rekenmachine</b><button onclick="$('#rekenmachine').hidden=true" aria-label="Sluiten">✕</button></div><div class="rmhist">${esc(RM.hist)}</div><div class="rmscherm" id="rmScherm">${esc(RM.uit)||'0'}</div>
    <div class="rmtoetsen">${t.map(k=>`<button class="${/[÷×−+=]/.test(k)?'op':k==='C'?'wis':''}" onclick="rmToets('${k}')">${k}</button>`).join('')}<button onclick="rmToets('√')">√</button><button onclick="rmToets('π')">π</button><button onclick="rmToets('^')">xʸ</button><button onclick="rmToets('⌫')">⌫</button><button class="op" onclick="rmNaarAntw()" title="Zet in antwoordvak">→ vak</button></div></div>`;
}
function rmToets(k){
  if(k==='C'){RM.uit='';RM.hist=''} else if(k==='⌫') RM.uit=RM.uit.slice(0,-1);
  else if(k==='='){ const r=rmReken(RM.uit); RM.hist=RM.uit+' ='; RM.uit=isFinite(r)?nl(r,8).replace(/\./g,''):'Fout' }
  else { if(RM.uit==='Fout') RM.uit=''; RM.uit+=k }
  $('#rmScherm').textContent=RM.uit||'0'; $('.rmhist').textContent=RM.hist;
}
function rmReken(s){
  s=s.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/,/g,'.').replace(/(\d+(?:\.\d+)?)%/g,'($1/100)').replace(/√\(?(\d+(?:\.\d+)?)\)?/g,'Math.sqrt($1)').replace(/\^/g,'**').replace(/π/g,'Math.PI');
  if(!/^[\d+\-*/().\sMathsqrtPI]*$/.test(s)) return NaN;
  try{ return Function('"use strict";return ('+s+')')() }catch(e){ return NaN }
}
function rmNaarAntw(){ const a=$('#antw'); if(a&&!a.disabled&&RM.uit&&RM.uit!=='Fout'){ a.value=RM.uit; $('#rekenmachine').hidden=true } }

// ===== Docentendashboard: klassenoverzicht, leerlingdetail, hardnekkige fouten, klasinstellingen en export =====
let DOC={code:'',data:null,klas:''};
function metStaat(st,f){ const oud=S; S=Object.assign(nieuweStaat(),st); try{ return f() } finally { S=oud } }

SCHERMEN.docentLogin=function(){
  if(gsMaster()&&serverModus()&&!DOC.data&&!DOC.masterBezig){ DOC.masterBezig=true; setTimeout(()=>masterIn(gsMasterCode(),true),0) }
  return `<div class="wrap" style="max-width:520px"><div class="kaart"><span class="eyebrow" style="color:var(--knop)">Docent</span><h2 style="margin:6px 0 10px">Docentendashboard</h2>
   ${serverModus()?`<label class="label">Docentcode</label><input type="password" id="dCode" autocomplete="off" autocapitalize="off" onkeydown="if(event.key==='Enter')docentIn()"><div class="voet"><button class="knop vol" onclick="docentIn()">Inloggen</button></div>`:
   `<p class="zacht">Testmodus: er is nog geen server ingesteld. Je ziet alleen de leerling op dit apparaat.</p><div class="voet"><button class="knop vol" onclick="docentLokaal()">Bekijk leerling op dit apparaat</button></div>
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
  DOC.code='DEMO'; DOC.srv=''; DOC.klas=''; DOC.data={klassen:kl,leerlingen:L,topfouten:[],klasinst:{},lokaal:true,demo:true,iep:true,beheerder:true,pilot:{prefix:SCHOOL||'KU',school:SCHOOL&&PILOTS[SCHOOL]?PILOTS[SCHOOL].school:'Demoschool',eind:''}}; go('docent');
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
  try{ const j=await api('overzicht',{docentcode:code}); DOC.code=code; DOC.data=j; DOC.dossier=null; go('docent'); laadDossier() }
  catch(e){ go(DEV?'dev':'docentLogin'); melding((DEV?'Ontwikkelaarsmodus staat aan. ':'')+'Docentendashboard: '+esc(e.message)+' (zet MASTER_CODE in de scripteigenschappen van de server).') }
}
// kleine samenvatting van deze leerling, alleen getallen (scholenplatform: klassenoverzicht en kwaliteitsdashboard)
// directie of intern begeleider (kwaliteitscode): door naar het kwaliteitsdashboard; de code gaat mee voor dit tabblad
function naarKwaliteit(){ try{ sessionStorage.setItem('opn-kwaliteitscode',DOC.code) }catch(e){} location.href='/kwaliteit/' }
function samenvattingRij(){
  const w=[0,1,2,3].reduce((s,i)=>s+((S.week||{})[weekId(new Date(Date.now()-i*7*864e5))]||0),0);
  return {'Huidig niveau':S.niv||'','Startniveau':S.plaatsing?S.plaatsing.niv:'','Hoogst ontgrendeld':S.max||'','Oefentijd totaal (min)':Math.round((S.tijd||0)/60),
    'Oefentijd deze week (min)':Math.round(((S.week||{})[weekId()]||0)/60),'Oefentijd 4 weken (min)':Math.round(w/60),'Opgaven gemaakt':S.aantal||0,
    'Getallen %':S.niv?domB(S.niv,'G'):'','Verhoudingen %':S.niv?domB(S.niv,'V'):'','Meten en meetkunde %':S.niv?domB(S.niv,'M'):'','Verbanden %':S.niv?domB(S.niv,'B'):'',
    'Open fouten':fbOpen().length,'Zeker én fout (open)':fbOpen().filter(([k,f])=>f.zf).length,'Toetsen geslaagd':Object.keys(S.diplomas||{}).length};
}
function docentLokaal(){
  if(!S||!S.naam){ melding('Er staat geen leerling op dit apparaat.'); return }
  const r={'Leerling-ID':S.id,'Naam':S.naam,'Klas':S.klas,'Herstelcode':S.code,'Laatst gezien':S.upd,'Huidig niveau':S.niv,'Hoogst ontgrendeld':S.max,'Oefentijd totaal (min)':Math.round(S.tijd/60),'Oefentijd deze week (min)':Math.round((S.week[weekId()]||0)/60),'Opgaven gemaakt':S.aantal,
    'Getallen %':domB(S.niv,'G'),'Verhoudingen %':domB(S.niv,'V'),'Meten en meetkunde %':domB(S.niv,'M'),'Verbanden %':domB(S.niv,'B'),'Open fouten':fbOpen().length,'Zeker én fout (open)':fbOpen().filter(([k,f])=>f.zf).length,'Toetsen geslaagd':Object.keys(S.diplomas).length};
  DOC.data={klassen:KLASSEN,leerlingen:[r],topfouten:[],klasinst:{},lokaal:true}; DOC.dossier=null; go('docent');
}
async function docentVernieuw(){ if(DOC.data&&DOC.data.lokaal) return docentLokaal(); try{ DOC.data=await api('overzicht',{docentcode:DOC.code}); go('docent'); laadDossier() }catch(e){ melding(esc(e.message)) } }

const KOLOM=['Getallen %','Verhoudingen %','Meten en meetkunde %','Verbanden %'];
SCHERMEN.docent=function(){
  if(!DOC.data) return SCHERMEN.docentLogin();
  const d=DOC.data; const ll=d.leerlingen.filter(l=>!DOC.klas||l.Klas===DOC.klas).sort((a,b)=>String(a.Klas).localeCompare(String(b.Klas))||String(a.Naam).localeCompare(String(b.Naam)));
  const pc=v=>v===''||v==null?'<td class="zacht">–</td>':`<td><span class="pctcel ${v>=80?'hoog':v<50?'laag':''}">${v}%</span></td>`;
  const perNiv={}; ll.forEach(l=>{ const n=l['Huidig niveau']||0; perNiv[n]=(perNiv[n]||0)+1 });
  const inst=DOC.klas&&d.klasinst?d.klasinst[DOC.klas]:null;
  const pb=d.pilot?`<div class="kaart pilotbalk" style="margin:-4px 0 16px"><b>${SCHOOLTHEMAS[SCHOOL]&&SCHOOLTHEMAS[SCHOOL].voorbeeld?'':'Pilot '}${esc(d.pilot.school||'')}</b>${d.pilot.eind?' · tot en met '+esc(d.pilot.eind):''}${d.demo?' · <b>demo met verzonnen leerlingen</b>':''} · Namen staan niet in de app, alleen nummers. ${d.rol==='kwaliteit'?`<button class="knop klein" onclick="naarKwaliteit()">Kwaliteitsdashboard</button>`:`<button class="knop klein" onclick="docCodes()">Codekaartjes</button>`}</div>`:'';
  return `<div class="wrap"><div class="top"><h1>Docentendashboard</h1><button class="knop zacht klein" onclick="docentVernieuw()">↻ Vernieuwen</button><button class="knop klein" onclick="docWerkbladen()">Werkbladen</button>${d.lokaal&&!d.demo?'':'<button class="knop zacht klein" onclick="docIep()">IEP</button>'}<button class="knop zacht klein" onclick="docAnalyse()">Analyse van de vragen</button><button class="knop zacht klein" onclick="docEffect()">Effectmeting</button><button class="knop zacht klein" onclick="docStem()">Voorleesstem</button><button class="knop zacht klein" onclick="exportCsv()">CSV</button><button class="knop zacht klein" onclick="exportJson()">JSON</button>${d.lokaal?'':(DEV?'<button class="knop zacht klein" onclick="go(\'dev\')">🛠 Ontwikkelaar</button>':'<button class="knop zacht klein" onclick="devAan()">🛠 Ontwikkelaarsmodus</button>')}</div>
   ${pb}
   <div class="nivkeuze klassen"><button class="${!DOC.klas?'aan':''}" onclick="DOC.klas='';go('docent')">Alle klassen</button>${d.klassen.map(k=>`<button class="${DOC.klas===k?'aan':''}" onclick="DOC.klas='${esc(k)}';go('docent')">${esc(k)}</button>`).join('')}</div>
   <div class="statstrook" style="margin:16px 0 22px"><div><small>Leerlingen</small><span class="getal">${ll.length}</span></div><div><small>Gemiddeld niveau</small><span class="getal">${ll.length?nl(ll.reduce((s,l)=>s+(+l['Huidig niveau']||0),0)/ll.length,1):'–'}</span></div><div><small>Opgaven deze selectie</small><span class="getal">${ll.reduce((s,l)=>s+(+l['Opgaven gemaakt']||0),0)}</span></div><div><small>Verdeling niveaus</small><span class="klein">${Object.keys(perNiv).sort().map(n=>`N${n}: ${perNiv[n]}`).join(' · ')||'–'}</span></div></div>
   ${inst?`<div class="kaart" style="margin-bottom:18px"><b>Instellingen ${esc(DOC.klas)}</b> <label style="margin-left:16px"><input type="checkbox" ${inst.toetsVrij?'checked':''} onchange="klasInst('${esc(DOC.klas)}',this.checked)"> Rekentoets mag automatisch open</label>${d.pilot?`<label style="margin-left:16px"><input type="checkbox" ${inst.nameting?'checked':''} onchange="klasInstZet('${esc(DOC.klas)}','nameting',this.checked)"> Eindmeting open</label>`:''}${opdrachtDocentHtml(DOC.klas,inst)}</div>`:''}
   ${serverMeldingHtml()}
   ${terugblikHtml(d)}
   ${signaalSamenvatting(ll)}
   <div class="kaart tabelwrap"><table><thead><tr><th>Naam</th><th>Klas</th><th>Niveau</th><th>IEP</th>${KOLOM.map(k=>`<th>${k.replace(' %','').replace('Meten en meetkunde','Meten')}</th>`).join('')}<th>Open fouten</th><th>Zeker&nbsp;én&nbsp;fout</th><th>Toetsen</th><th>Min. week</th><th>Laatst</th><th>Signalen</th><th>ID / code</th></tr></thead><tbody>
   ${ll.map(l=>`<tr class="klik" onclick="docentLeerling('${esc(l['Leerling-ID'])}')"><td><b>${esc(l.Naam)}</b></td><td>${esc(l.Klas)}</td><td><b>${l['Huidig niveau']||'–'}</b></td><td class="klein">${iepTekst(l.IEP)} ${iepVergelijk(+l['Huidig niveau'],l.IEP)}</td>${KOLOM.map(k=>pc(l[k])).join('')}<td>${l['Open fouten']||0}</td><td>${l['Zeker én fout (open)']?`<b style="color:var(--fout)">${l['Zeker én fout (open)']}</b>`:0}</td><td>${l['Toetsen geslaagd']||0}</td><td>${l['Oefentijd deze week (min)']||0}</td><td>${datumKort(l['Laatst gezien'])}</td><td class="klein">${signalenHtml(l)}</td><td class="zacht klein">${esc(l['Leerling-ID'])}<br>${esc(l.Herstelcode||'')}</td></tr>`).join('')||'<tr><td colspan="14" class="zacht">Nog geen leerlingen.</td></tr>'}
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
const DOSSIER_VAKKEN=[['rekenen','Rekenen'],['taal','Taal'],['lezen','Begrijpend lezen'],['engels','Engels'],['topo','Topo'],['typen','Typen'],['geschiedenis','Geschiedenis'],['natuur','Natuur & Techniek'],['verkeer','Verkeer'],['burgerschap','Burgerschap']];
async function laadDossier(){
  if(!DOC.code||!DOC.data||DOC.data.lokaal||DOC.data.demo||!serverModus()) return;
  try{ DOC.dossier=await api('dossier',{docentcode:DOC.code,weken:rapportWeken()}); const el=document.getElementById('dossierKaart'); if(el) el.outerHTML=dossierHtml() }catch(e){}
}
function dossierHtml(){
  const d=DOC.dossier; if(!d||!Array.isArray(d.leerlingen)) return '<div id="dossierKaart"></div>';
  const ll=d.leerlingen.filter(l=>!DOC.klas||l.klas===DOC.klas).sort((a,b)=>String(a.klas).localeCompare(String(b.klas))||a.nummer-b.nummer);
  const vk=DOSSIER_VAKKEN.filter(([id])=>ll.some(l=>l.vakken&&l.vakken[id]));
  if(!vk.length) return '<div id="dossierKaart"></div>';
  const cel=v=>v&&v.n?`<td><b>${v.n}</b> <span class="zacht klein">${v.n<12?(v.p||0)+'%':''}</span></td>`:'<td class="zacht">–</td>';
  return `<div id="dossierKaart">${groepsoverzichtHtml(ll)}${rapportenKaartHtml()}<h2 class="sectie">Alle vakken${DOC.klas?' in '+esc(DOC.klas):''}</h2>
    <p class="zacht klein">Per leerling het niveau in elk vak van Op Niveau en hoe ver de leerling op weg is naar het volgende niveau. Een streepje: in dat vak nog niet geoefend.</p>
    <div class="kaart tabelwrap"><table><thead><tr><th>Leerling</th><th>Groep</th>${vk.map(([,n])=>`<th>${esc(n)}</th>`).join('')}<th>Oefendagen</th></tr></thead><tbody>
    ${ll.map(l=>`<tr><td><b>Nr ${esc(l.nummer)}</b></td><td>${esc(l.klas)}</td>${vk.map(([id])=>cel(l.vakken[id])).join('')}<td>${Math.max(0,...Object.values(l.vakken||{}).map(v=>v.od||0))||'–'}</td></tr>`).join('')}
    </tbody></table></div></div>`;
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
    <div class="grpanelen">${panelen}</div></div>` }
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
  if(DOC.data.lokaal) j={leerling:{id:S.id,naam:S.naam,klas:S.klas,code:S.code},staat:S,fouten:[],iep:[],toetsen:S.toetsen.map(t=>({'Datum/tijd':t.tijd,'Niveau':t.niveau,'Poging':t.poging,'Totaal %':t.totaal,'Geslaagd':t.geslaagd?'ja':'nee','Terug naar domeinen':(t.terug||[]).map(d=>DOM[d].naam).join(', ')}))};
  else try{ j=await api('leerling',{docentcode:DOC.code,id}) }catch(e){ melding(esc(e.message)); return }
  DOC.detail=j; go('docentLeerling');
}
SCHERMEN.docentLeerling=function(){
  const j=DOC.detail; const st=j.staat||{};
  return metStaat(st,()=>{
    const n=S.niv||1; const open=fbOpen().sort((a,b)=>(b[1].zf-a[1].zf)||(b[1].keer-a[1].keer));
    return `<div class="wrap"><div class="top"><button class="terug" onclick="go('docent')">← Klassenoverzicht</button><h1>${esc(j.leerling.naam)}</h1><span class="chip">${esc(j.leerling.klas)}</span><span class="chip">Niveau ${S.niv||'–'}</span><button class="knop klein" onclick="docWerkbladLeerling()">Werkblad</button><button class="knop zacht klein" onclick="exportLeerling()">JSON</button>${DOC.data&&DOC.data.pilot&&!DOC.data.demo?`<button class="knop zacht klein" onclick="docVervang('${esc(j.leerling.id)}')">Nieuwe code (kaartje kwijt)</button><button class="knop zacht klein" style="color:var(--fout)" onclick="docWis('${esc(j.leerling.id)}')">Gegevens wissen</button>`:''}</div>
    <p class="zacht">ID ${esc(j.leerling.id)} · herstelcode ${esc(j.leerling.code)} · ${S.aantal||0} opgaven · ${Math.round((S.tijd||0)/60)} minuten · instaptoets: ${S.plaatsing?`Niveau ${S.plaatsing.niv} (${datumKort(S.plaatsing.tijd)})${S.plaatsing.profiel?' · per domein: '+DOMEINEN.map(d=>d.kort+' '+S.plaatsing.profiel[d.id]).join(', '):''}`:'nog niet gemaakt'}</p>
    ${docentExtraHtml()}
    ${voortgangKaartHtml(j)}
    <div class="gotdash docent"><aside class="kaart totaal"><h3 class="kaartkop">Niveau ${n}</h3>${ringenSvg(DOMEINEN.map(d=>({b:domB(n,d.id),k:d.k})),nivB(n)+'%')}
      <div class="legenda">${DOMEINEN.map(d=>`<span><i style="background:${d.k}"></i>${d.kort} ${domB(n,d.id)}%</span>`).join('')}</div></aside>
     <div class="kaart"><h3 class="kaartkop">Voortgang per niveau</h3><div class="tabelwrap"><table><thead><tr><th>Niveau</th>${DOMEINEN.map(d=>`<th>${d.kort}</th>`).join('')}<th>Toets</th></tr></thead><tbody>${NIVEAUS.filter(x=>x.n<=Math.max(n,S.max||0)).map(x=>`<tr><td><b>${x.n}</b> <small class="zacht">${x.ref}</small></td>${DOMEINEN.map(d=>`<td>${domB(x.n,d.id)}%</td>`).join('')}<td>${S.diplomas[x.n]?'🎓 '+S.diplomas[x.n].score+'%':''}</td></tr>`).join('')}</tbody></table></div>
      <h3 class="kaartkop" style="margin-top:18px">Onderdelen op Niveau ${n}</h3>${DOMEINEN.map(d=>`<p class="klein" style="margin:4px 0"><b style="color:${d.k}">${d.kort}:</b> ${SUBDOMEINEN[d.id].map(s=>{const b=subB(n,d.id,s.id);return b===null?'':`${esc(s.naam)} ${b}%`}).filter(x=>x).join(' · ')}</p>`).join('')}</div></div>
    <h2 class="sectie">Foutenbank (open)</h2><div class="kaart tabelwrap"><table><thead><tr><th></th><th>Leerdoel</th><th>Niveau</th><th>Domein</th><th>Keer fout</th><th>Laatste antwoord</th><th>Goed</th><th>Herhaald goed</th></tr></thead><tbody>${open.map(([k,f])=>`<tr><td>${f.zf?'<b style="color:var(--fout)" title="Zeker én fout">!</b>':''}</td><td>${esc(LD[k].naam)}</td><td>${LD[k].niv}</td><td>${DOM[LD[k].dom].kort}</td><td>${f.keer||1}</td><td>${esc(f.gegeven||'')}</td><td>${esc(f.juist||'')}</td><td>${f.rij||0}/${f.nodig}</td></tr>`).join('')||'<tr><td colspan="8" class="zacht">Geen open fouten.</td></tr>'}</tbody></table></div>
    <h2 class="sectie">Toetsen</h2><div class="kaart tabelwrap"><table><thead><tr><th>Datum</th><th>Soort</th><th>Niveau</th><th>Poging</th><th>Totaal</th><th>Geslaagd</th><th>Terug naar</th></tr></thead><tbody>${(j.toetsen||[]).slice().reverse().map(t=>`<tr><td>${datumKort(t['Datum/tijd'])}</td><td>${esc(t.Soort||'Rekentoets')}</td><td>${t.Niveau}</td><td>${t.Poging||''}</td><td>${t['Totaal %']}%</td><td>${t.Geslaagd}</td><td>${esc(t['Terug naar domeinen']||'')}</td></tr>`).join('')||'<tr><td colspan="7" class="zacht">Nog geen toetsen.</td></tr>'}</tbody></table></div>
    ${(j.fouten||[]).length?`<h2 class="sectie">Laatste fouten</h2><div class="kaart tabelwrap"><table><thead><tr><th>Datum</th><th>Niveau</th><th>Leerdoel</th><th>Vraagtype</th><th>Antwoord</th><th>Goed</th><th>Zeker/gok</th><th>Fouttype</th></tr></thead><tbody>${j.fouten.slice(-40).reverse().map(f=>`<tr><td>${datumKort(f['Datum/tijd'])}</td><td>${f.Niveau}</td><td>${esc(LD[f.Leerdoel]?LD[f.Leerdoel].naam:f.Leerdoel)}</td><td>${esc(f.Vraagtype)}</td><td>${esc(f['Gegeven antwoord'])}</td><td>${esc(f['Juiste antwoord'])}</td><td>${esc(f['Zeker/gok'])}</td><td>${esc(f.Fouttype)}</td></tr>`).join('')}</tbody></table></div>`:''}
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
  if(!DOC.sj) return '<div class="kaart"><p class="zacht">De kwaliteitscontrole kon niet worden geladen. Staat de nieuwste Code.gs in Apps Script (Implementeren › Nieuwe versie)?</p></div>';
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
  if(!m.length) return d.topmisc&&d.topmisc.length?'<p class="zacht klein">Instructiegroepjes verschijnen zodra Code.gs is bijgewerkt (nieuwe versie implementeren).</p>':'';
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
  return `<div class="kaart servermelding"><b>De server is ouder dan de app.</b> Plak de nieuwe <code>server/Code.gs</code> in Apps Script en kies Implementeren › Implementaties beheren › bewerken › Nieuwe versie. Zet daarna bij Projectinstellingen › Scripteigenschappen je docentcode als <code>DOCENT_CODE</code>, dan blijft die bij volgende updates staan. <span class="zacht">(server ${serverVersie}, app vraagt ${SERVER_MIN})</span></div>`;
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
    ${it.vorm==='mc'?`<ol type="A" class="vraag" style="font-size:clamp(18px,2vw,26px)">${it.opties.map(o=>`<li>${o.t}</li>`).join('')}</ol>`:''}
    <div id="bordUit" hidden style="margin-top:18px"><div class="fb goed"><b>Antwoord: ${juist||'zie de uitwerking'}</b></div>${uitwerkingHtml(it)}${contrastHtml(it)}</div>
    <div class="bordvoet"><button class="knop" onclick="const u=$('#bordUit');u.hidden=!u.hidden;this.textContent=u.hidden?'Toon de uitwerking':'Verberg de uitwerking'">Toon de uitwerking</button><button class="knop zacht" onclick="bordOpgave('${ldId}',${i})">Andere getallen</button><button class="knop zacht" onclick="$('#bord').remove()">Sluiten</button></div></div>`;
  document.body.appendChild(el); try{ toegankelijk(el) }catch(e){}
}

// ---------- rapporten: weekrapport voor de leerkracht, vierwekenrapport en ijkmomenten voor de schoolleiding ----------
// Gebouwd op het leerlingdossier (DOC.dossier) met de wekelijkse momentopnamen van de server (l.hist[maandag][vak] = [niveau, %, oefendagen]).
// Alleen leerlingnummers en getallen. "Download pdf" gebruikt de printfunctie van de browser (Opslaan als pdf).
const RAP={soort:'',week:'',bewerk:false};
const rNl=v=>v==null?'–':v.toFixed(1).replace('.',',');
const RAP_VAKKEN=[['rekenen','Rekenen','#d96f0e'],['taal','Taal','#1a9585'],['lezen','Begrijpend lezen','#7b55d6']];
const MAANDNAAM=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
const rDag=w=>new Date(w+'T12:00:00Z');
const rIso=d=>d.toISOString().slice(0,10);
function rMaandag(d){ const x=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),12)); x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7); return rIso(x) }
function rPlus(w,weken){ const d=rDag(w); d.setUTCDate(d.getUTCDate()+7*weken); return rIso(d) }
function rWeekNr(w){ const d=rDag(w); d.setUTCDate(d.getUTCDate()+3-(d.getUTCDay()+6)%7); const j=new Date(Date.UTC(d.getUTCFullYear(),0,4)); return 1+Math.round(((d-j)/864e5-3+(j.getUTCDay()+6)%7)/7) }
function rDatum(w,metJaar){ const d=rDag(w); return d.getUTCDate()+' '+MAANDNAAM[d.getUTCMonth()]+(metJaar?' '+d.getUTCFullYear():'') }
function rPeriode(van,tot){ const z=rPlus(tot,1), e=rDag(z); e.setUTCDate(e.getUTCDate()-1); return rDatum(van,false)+' t/m '+rDatum(rIso(e),true) }
const rNuWeek=()=>(DOC.dossier&&DOC.dossier.week)||rMaandag(new Date());
// de weken die het dashboard bij de server opvraagt: de laatste 13 maandagen (genoeg voor weekrapporten en drie blokken van vier weken)
function rapportWeken(){ const nu=rMaandag(new Date()); return Array.from({length:13},(_,i)=>rPlus(nu,-i)) }
// stand van een leerling in een vak op een week: niveau + deel op weg (4,37); Algemeen = gemiddelde van Rekenen, Taal, Begrijpend lezen
function rWaarde(l,wk,id){ const h=l.hist&&l.hist[wk]; if(!h) return null;
  if(id==='alg'){ const w=RAP_VAKKEN.map(([v])=>h[v]?grWaarde({n:h[v][0],p:h[v][1]}):null).filter(x=>x!=null); return w.length?w.reduce((a,b)=>a+b,0)/w.length:null }
  return h[id]?grWaarde({n:h[id][0],p:h[id][1]}):null }
function rOefendagen(l,wk){ const h=l.hist&&l.hist[wk]; return h?Math.max(0,...Object.values(h).map(x=>x[2]||0)):0 }
function rVakkenVan(ll){ return GR_VAKKEN.filter(([id])=>ll.some(l=>l.hist&&Object.keys(l.hist).some(w=>rWaarde(l,w,id)!=null))) }
const rGemOp=(ll,wk,id)=>grGem(ll.map(l=>rWaarde(l,wk,id)).filter(x=>x!=null));
const rOpNiv=(ll,wk,id)=>{ const m=ll.filter(l=>grVerwacht(l.klas)!=null&&rWaarde(l,wk,id)!=null); return m.length?Math.round(100*m.filter(l=>rWaarde(l,wk,id)>=grVerwacht(l.klas)).length/m.length):null };
const rGroei=(a,b)=>a==null||b==null?'':(b-a>=0.005?'+':b-a<=-0.005?'−':'±')+Math.abs(b-a).toFixed(2).replace('.',',');
const rGroeiPct=(a,b)=>a==null||b==null?'':(Math.round(100*(b-a))>0?'+':Math.round(100*(b-a))<0?'−':'±')+Math.abs(Math.round(100*(b-a)));

// ---------- lijngrafiek: gemiddeld niveau per week of per ijkmoment, één lijn per vak ----------
function rLijnSvg(punten,labels,series,ref){
  // punten: [{id, naam, kleur, w:[waarde|null per label]}]; ref = niveau dat bij de groep hoort (gestippeld)
  const W=640,H=230,L=34,R=150,T=12,B=30, alle=series.flatMap(s=>s.w).filter(x=>x!=null).concat(ref?[ref]:[]);
  if(!alle.length) return '<p class="zacht klein">Nog geen gegevens.</p>';
  let lo=Math.max(0,Math.floor(Math.min(...alle)-.3)), hi=Math.ceil(Math.max(...alle)+.3); if(hi-lo<2) hi=lo+2;
  const sx=i=>L+(W-L-R)*(labels.length<2?.5:i/(labels.length-1)), sy=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
  let g=''; for(let v=lo;v<=hi;v++) g+=`<line x1="${L}" x2="${W-R}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--lijn)" stroke-width="1"/><text x="${L-8}" y="${sy(v)+4}" text-anchor="end" font-size="11" fill="var(--zacht)">${v}</text>`;
  labels.forEach((t,i)=>{ if(labels.length<=9||(labels.length-1-i)%2===0) g+=`<text x="${sx(i)}" y="${H-10}" text-anchor="${labels.length>1&&i===0?'start':labels.length>1&&i===labels.length-1?'end':'middle'}" font-size="11" fill="var(--zacht)">${esc(t)}</text>` });
  if(ref) g+=`<line x1="${L}" x2="${W-R}" y1="${sy(ref)}" y2="${sy(ref)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  const eind=[];
  series.forEach(s=>{ let d='',aan=false; s.w.forEach((v,i)=>{ if(v==null){ aan=false; return } d+=(aan?'L':'M')+sx(i).toFixed(1)+' '+sy(v).toFixed(1); aan=true });
    g+=`<path d="${d}" fill="none" stroke="${s.kleur}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.w.forEach((v,i)=>{ if(v!=null) g+=`<circle cx="${sx(i)}" cy="${sy(v)}" r="4" fill="${s.kleur}" stroke="var(--kaart)" stroke-width="2"><title>${esc(s.naam)} · ${esc(labels[i])}: niveau ${rNl(v)}</title></circle>` });
    const li=s.w.map((v,i)=>v!=null?i:-1).filter(i=>i>=0).pop(); if(li!=null&&li>=0) eind.push({y:sy(s.w[li]),t:s.naam+' '+rNl(s.w[li])}) });
  eind.sort((a,b)=>a.y-b.y); for(let i=1;i<eind.length;i++) if(eind[i].y-eind[i-1].y<14) eind[i].y=eind[i-1].y+14;
  eind.forEach(e=>{ g+=`<text x="${W-R+6}" y="${e.y+4}" font-size="11.5" font-weight="700" fill="var(--ink)">${esc(e.t)}</text>` });
  const leg=series.map(s=>`<span><i style="background:${s.kleur}"></i>${esc(s.naam)}</span>`).join('');
  return `<div class="rlegenda">${leg}${ref?'<span><i class="streep"></i>niveau van de groep</span>':''}</div><svg class="grafiek" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gemiddeld niveau per vak">${g}</svg>` }
function rSeries(ll,weken){ return RAP_VAKKEN.map(([id,naam,kleur])=>({id,naam,kleur,w:weken.map(wk=>rGemOp(ll,wk,id))})).filter(s=>s.w.some(x=>x!=null)) }

// ---------- kaart in het dashboard: welke rapporten klaarstaan ----------
function rapportenKaartHtml(){
  const d=DOC.dossier; if(!d||!Array.isArray(d.leerlingen)||!d.leerlingen.some(l=>l.hist)) return '';
  const nu=rNuWeek(), leiding=DOC.data&&(DOC.data.rol==='kwaliteit'||DOC.data.demo);
  const wkKnop=w=>`<button class="knop zacht klein" onclick="rapportOpen('week','${w}')">${w===nu?'Deze week (week '+rWeekNr(w)+')':'Week '+rWeekNr(w)+' · '+rDatum(w)}</button>`;
  const blok=i=>{ const e=rPlus(nu,-4*i), b=rPlus(e,-3); return `<button class="knop zacht klein" onclick="rapportOpen('vier','${e}')">Week ${rWeekNr(b)} t/m ${rWeekNr(e)}${i===0?' (tot nu)':''}</button>` };
  const ijk=(d.ijkmomenten||[]).map(m=>`<span class="chip zacht">${esc(m.titel)} · ${esc(rDatum(m.datum,true))}</span>`).join(' ');
  return `<div class="kaart rapportkaart"><h3>Rapporten om te printen of als pdf te bewaren</h3>
    <p class="klein zacht">Elke maandag staat het rapport van de afgelopen week klaar. Alleen leerlingnummers: koppel ze aan uw eigen naamlijst.</p>
    <div class="rknoppen"><b>Weekrapport${DOC.klas?' '+esc(DOC.klas):' per groep'}</b>${[0,1,2,3].map(i=>wkKnop(rPlus(nu,-i))).join('')}</div>
    ${leiding?`<div class="rknoppen"><b>Rapport per vier weken voor de schoolleiding</b>${[0,1,2].map(blok).join('')}</div>
    <div class="rknoppen"><b>IJkmomenten</b>${ijk||'<span class="zacht klein">nog geen</span>'} <button class="knop zacht klein" onclick="rapportOpen('ijk','')">Rapport ijkmomenten</button>${DOC.data.rol==='kwaliteit'||DOC.data.demo?`<button class="knop zacht klein" onclick="RAP.bewerk=!RAP.bewerk;go('docent')">${RAP.bewerk?'Sluiten':'Instellen'}</button>`:''}</div>
    ${RAP.bewerk?ijkInstellenHtml():''}`:''}
  </div>` }
function rapportOpen(soort,week){ RAP.soort=soort; RAP.week=week; go('rapport'); scrollTo(0,0) }

// ---------- ijkmomenten instellen (schoolleiding) ----------
function ijkInstellenHtml(){
  const lijst=(DOC.dossier.ijkmomenten||[]).concat([{titel:'',datum:''}]).slice(0,8);
  return `<div class="ijkinstel"><p class="klein zacht">Kies de momenten waarop u de groepen wilt vergelijken, bijvoorbeeld rond uw eigen toetsmomenten. Hooguit acht. Een leeg vak telt niet mee.</p>
    ${lijst.map((m,i)=>`<div class="ijkrij"><input class="ijkt" maxlength="40" placeholder="Bijv. Na de herfstvakantie" value="${esc(m.titel)}" aria-label="Naam ijkmoment ${i+1}"><input class="ijkd" type="date" value="${esc(m.datum)}" aria-label="Datum ijkmoment ${i+1}"></div>`).join('')}
    <div class="voet" style="justify-content:flex-start;margin-top:8px"><button class="knop klein" onclick="ijkOpslaan()">Opslaan</button><button class="knop zacht klein" onclick="ijkRij()">Moment erbij</button></div></div>` }
function ijkRij(){ const r=[...document.querySelectorAll('.ijkrij')]; if(r.length>=8) return; const n=r[r.length-1].cloneNode(true); n.querySelectorAll('input').forEach(i=>i.value=''); r[r.length-1].after(n) }
async function ijkOpslaan(){
  const lijst=[...document.querySelectorAll('.ijkrij')].map(r=>({titel:r.querySelector('.ijkt').value.trim(),datum:r.querySelector('.ijkd').value})).filter(m=>m.titel&&m.datum);
  if(DOC.data.demo){ DOC.dossier.ijkmomenten=lijst.sort((a,b)=>a.datum.localeCompare(b.datum)); demoHist(DOC.dossier); RAP.bewerk=false; go('docent'); return }
  try{ const j=await api('ijkmomenten',{docentcode:DOC.code,ijkmomenten:lijst}); DOC.dossier.ijkmomenten=j.ijkmomenten; RAP.bewerk=false; await laadDossier(); go('docent') }catch(e){ melding(esc(e.message)) }
}

// ---------- het rapport zelf ----------
SCHERMEN.rapport=function(){
  if(!DOC.dossier||!RAP.soort) return SCHERMEN.docent();
  const school=(DOC.data&&DOC.data.pilot&&DOC.data.pilot.school)||'';
  const inhoud=RAP.soort==='week'?weekrapportHtml(school):RAP.soort==='vier'?vierwekenHtml(school):ijkrapportHtml(school);
  return `<div class="wrap rapportwrap"><div class="top geenprint"><button class="knop zacht klein" onclick="go('docent')">← Terug naar het dashboard</button><button class="knop klein" onclick="window.print()">Download pdf</button><span class="klein zacht">Kies bij printen "Opslaan als pdf" om het bestand te bewaren.</span></div>${inhoud}</div>` };
function rKop(titel,sub,school){ return `<div class="rkop"><div><div class="eyebrow">${esc(school||'Op Niveau')}</div><h1>${esc(titel)}</h1><p>${sub}</p></div><div class="rlogo">Op Niveau</div></div>` }
function rVoet(){ return `<p class="rvoet">Gemaakt op ${rDatum(rIso(new Date()),true)} met Op Niveau. Alleen leerlingnummers en getallen: Op Niveau bewaart geen namen. Niveau 4,5 = niveau 4 en halverwege op weg naar niveau 5. Groep 3 hoort bij niveau 1, groep 8 bij niveau 6.</p>` }
function rTegels(ll,van,tot,vk,groeiTekst){ return `<div class="statstrook grtegels">${vk.map(([id,naam])=>{ const a=rGemOp(ll,van,id), b=rGemOp(ll,tot,id), op=rOpNiv(ll,tot,id);
  return `<div><small>${esc(naam)}</small><span class="getal">${rNl(b)}</span><span class="klein ${b!=null&&a!=null&&b-a>0?'goedtekst':'zacht'}">${b!=null&&a!=null?rGroei(a,b)+' '+groeiTekst:''}</span><span class="klein zacht">${op!=null?op+'% op of boven groepsniveau':''}</span></div>` }).join('')}</div>` }

function weekrapportHtml(school){
  const d=DOC.dossier, wk=RAP.week, vorig=rPlus(wk,-1), weken=Array.from({length:8},(_,i)=>rPlus(wk,i-7));
  const klassen=(DOC.klas?[DOC.klas]:d.klassen).filter(k=>d.leerlingen.some(l=>l.klas===k));
  return klassen.map(k=>{ const ll=d.leerlingen.filter(l=>l.klas===k).sort((a,b)=>a.nummer-b.nummer), vk=rVakkenVan(ll), alleVk=DOSSIER_VAKKEN.filter(([id])=>ll.some(l=>l.hist&&l.hist[wk]&&l.hist[wk][id]));
    const verw=grVerwacht(k), niet=ll.filter(l=>rOefendagen(l,wk)-rOefendagen(l,vorig)<=0), onder=ll.filter(l=>verw!=null&&RAP_VAKKEN.filter(([id])=>{ const w=rWaarde(l,wk,id); return w!=null&&w<verw }).length>=2);
    const cel=(l,id)=>{ const b=l.hist&&l.hist[wk]&&l.hist[wk][id]; if(!b) return '<td class="zacht">–</td>'; const a=rWaarde(l,vorig,id), w=rWaarde(l,wk,id), g=rGroeiPct(a,w);
      return `<td><b>${b[0]}</b> <span class="zacht">${b[0]<12?b[1]+'%':''}</span>${g&&g!=='±0'?` <span class="rgroei ${g[0]==='+'?'plus':'min'}">${g}</span>`:''}</td>` };
    return `<section class="rapportblad">${rKop('Weekrapport '+k,'Week '+rWeekNr(wk)+' · '+rPeriode(wk,wk),school)}
      ${rTegels(ll,vorig,wk,vk,'deze week')}
      <div class="kaart"><h3>Gemiddeld niveau per week</h3>${rLijnSvg(null,weken.map(w=>'wk '+rWeekNr(w)),rSeries(ll,weken),verw)}</div>
      <div class="rtwee"><div class="kaart"><h3>Niet geoefend deze week</h3><p>${niet.length?niet.map(l=>'Nr '+l.nummer).join(', '):'Iedereen heeft geoefend.'}</p></div>
      <div class="kaart"><h3>Onder groepsniveau in twee of meer vakken</h3><p>${onder.length?onder.map(l=>'Nr '+l.nummer).join(', '):'Geen leerlingen.'}</p></div></div>
      <div class="kaart tabelwrap"><table class="rtabel"><thead><tr><th>Nr</th>${alleVk.map(([,n])=>`<th>${esc(n)}</th>`).join('')}<th>Oefendagen deze week</th></tr></thead><tbody>
      ${ll.map(l=>`<tr><td><b>${l.nummer}</b></td>${alleVk.map(([id])=>cel(l,id)).join('')}<td>${Math.max(0,rOefendagen(l,wk)-rOefendagen(l,vorig))}</td></tr>`).join('')}</tbody></table>
      <p class="klein zacht">Per vak: niveau, procent op weg naar het volgende niveau en (in kleur) hoeveel procent de leerling deze week is opgeschoten.</p></div>
      ${rVoet()}</section>` }).join('') }

function vierwekenHtml(school){
  const d=DOC.dossier, eind=RAP.week, begin=rPlus(eind,-4), weken=Array.from({length:12},(_,i)=>rPlus(eind,i-11)), ll=d.leerlingen, vk=rVakkenVan(ll);
  const klassen=d.klassen.filter(k=>ll.some(l=>l.klas===k)).sort((a,b)=>grGroep(a)-grGroep(b)||a.localeCompare(b)), max=Math.max(6,...klassen.map(k=>(grVerwacht(k)||0)+2));
  const panelen=vk.map(([id,naam])=>`<div class="kaart grpaneel"><h3>${esc(naam)}</h3>${grPerGroepSvg(klassen.map(k=>{ const m=ll.filter(l=>l.klas===k); return {naam:k,gem:rGemOp(m,eind,id),n:m.filter(l=>rWaarde(l,eind,id)!=null).length,verw:grVerwacht(k),op:rOpNiv(m,eind,id)} }),max)}</div>`).join('');
  const rij=k=>{ const m=ll.filter(l=>l.klas===k), od=grGem(m.map(l=>rOefendagen(l,eind)-rOefendagen(l,begin)));
    return `<tr><td><b>${esc(k)}</b></td><td>${m.length}</td>${vk.map(([id])=>{ const a=rGemOp(m,begin,id), b=rGemOp(m,eind,id); return `<td>${b!=null?'<b>'+rNl(b)+'</b>':'–'} ${a!=null&&b!=null?`<span class="rgroei ${b-a>0?'plus':'min'}">${rGroei(a,b)}</span>`:''}</td>` }).join('')}<td>${rOpNiv(m,eind,'alg')!=null?rOpNiv(m,eind,'alg')+'%':'–'}</td><td>${od!=null?nl(od,1):'–'}</td></tr>` };
  return `<section class="rapportblad">${rKop('Rapport per vier weken voor de schoolleiding','Week '+rWeekNr(rPlus(begin,1))+' t/m '+rWeekNr(eind)+' · '+rPeriode(rPlus(begin,1),eind),school)}
    ${rTegels(ll,begin,eind,vk,'in vier weken')}
    <div class="kaart"><h3>Gemiddeld niveau van de school per week</h3>${rLijnSvg(null,weken.map(w=>'wk '+rWeekNr(w)),rSeries(ll,weken),null)}</div>
    <div class="kaart tabelwrap"><h3>Per groep</h3><table class="rtabel"><thead><tr><th>Groep</th><th>Leerlingen</th>${vk.map(([,n])=>`<th>${esc(n)}</th>`).join('')}<th>Op groepsniveau</th><th>Oefendagen per leerling</th></tr></thead><tbody>${klassen.map(rij).join('')}</tbody></table>
    <p class="klein zacht">Gemiddeld niveau aan het eind van de periode en (in kleur) de groei in deze vier weken. "Op groepsniveau" gaat over Algemeen: het gemiddelde van Rekenen, Taal en Begrijpend lezen.</p></div>
    <div class="grpanelen">${panelen}</div>${rVoet()}</section>` }

function ijkrapportHtml(school){
  const d=DOC.dossier, nu=rNuWeek(), ll=d.leerlingen, ijk=(d.ijkmomenten||[]).map(m=>Object.assign({wk:rMaandag(rDag(m.datum))},m)), voorbij=ijk.filter(m=>m.wk<=nu), vk=rVakkenVan(ll);
  const klassen=d.klassen.filter(k=>ll.some(l=>l.klas===k)).sort((a,b)=>grGroep(a)-grGroep(b)||a.localeCompare(b));
  const tabel=(id,naam)=>`<div class="kaart tabelwrap"><h3>${esc(naam)}</h3><table class="rtabel"><thead><tr><th>Groep</th>${ijk.map(m=>`<th>${esc(m.titel)}<br><span class="zacht">${esc(rDatum(m.datum))}</span></th>`).join('')}<th>Groei</th></tr></thead><tbody>
    ${klassen.map(k=>{ const m=ll.filter(l=>l.klas===k), w=ijk.map(x=>x.wk<=nu?rGemOp(m,x.wk,id):null), eerste=w.find(x=>x!=null), laatste=w.filter(x=>x!=null).pop();
      return `<tr><td><b>${esc(k)}</b></td>${w.map((v,i)=>`<td>${ijk[i].wk>nu?'<span class="zacht">nog niet</span>':v!=null?rNl(v):'–'}</td>`).join('')}<td>${eerste!=null&&laatste!=null&&w.filter(x=>x!=null).length>1?`<span class="rgroei ${laatste-eerste>0?'plus':'min'}">${rGroei(eerste,laatste)}</span>`:'–'}</td></tr>` }).join('')}</tbody></table></div>`;
  return `<section class="rapportblad">${rKop('Rapport ijkmomenten','Schooljaar '+(ijk.length?rDag(ijk[0].datum).getUTCFullYear()+'-'+(rDag(ijk[0].datum).getUTCFullYear()+1):'')+' · '+voorbij.length+' van de '+ijk.length+' momenten voorbij',school)}
    <div class="kaart"><h3>Gemiddeld niveau van de school per ijkmoment</h3>${voorbij.length?rLijnSvg(null,voorbij.map(m=>m.titel),rSeries(ll,voorbij.map(m=>m.wk)),null):'<p class="zacht">Het eerste ijkmoment moet nog komen.</p>'}</div>
    ${vk.map(([id,naam])=>tabel(id,naam)).join('')}
    <p class="klein zacht">Per ijkmoment de stand aan het eind van die week. Groei = verschil tussen het eerste en het laatste ijkmoment dat voorbij is.</p>${rVoet()}</section>` }

// ---------- demo: verzonnen geschiedenis per week ----------
function demoHist(dos){
  let z=7; const rnd=()=>(z=(z*9301+49297)%233280)/233280, nu=rMaandag(new Date());
  if(!dos.ijkmomenten||!dos.ijkmomenten.length){ const j=new Date().getMonth()>=7?new Date().getFullYear():new Date().getFullYear()-1;
    dos.ijkmomenten=[{titel:'Begin schooljaar',datum:j+'-09-15'},{titel:'Na de herfstvakantie',datum:j+'-11-02'},{titel:'Midden schooljaar',datum:(j+1)+'-02-01'},{titel:'Eind schooljaar',datum:(j+1)+'-06-15'}] }
  dos.week=nu; const weken=rapportWeken().concat(dos.ijkmomenten.map(m=>rMaandag(rDag(m.datum))).filter(w=>w<=nu));
  dos.leerlingen.forEach(l=>{ l.hist={}; const tempo={}; Object.keys(l.vakken).forEach(v=>tempo[v]=.015+rnd()*.05);
    weken.forEach(wk=>{ const terug=Math.round((rDag(nu)-rDag(wk))/6048e5), h={};
      Object.entries(l.vakken).forEach(([v,x])=>{ const w=Math.max(1,x.n+x.p/100-tempo[v]*terug); h[v]=[Math.floor(w),Math.min(99,Math.round(100*(w-Math.floor(w)))),Math.max(0,x.od-Math.round(terug*(1.5+rnd())))] });
      l.hist[wk]=h }) });
  return dos }

// ===== Werkbladen per leerling of groep, IEP-resultaten en voortgangsgrafiek (docentendashboard) =====

// ---------- IEP ----------
// IEP (Bureau ICE) heeft geen openbare koppeling: de leerkracht neemt niveau en ontwikkelscore over (typen of plakken uit Excel).
// IEP-niveaus gaan per leerjaar: 5a = halverwege groep 5, 5b = eind groep 5. In de app is Niveau 1 = groep 3, dus groep g
// hoort bij Niveau g−2. Op de grafiek is y = Niveau − 1 + het deel van dat niveau dat af is (eind Niveau 3 = 3 = eind groep 5).
const IEP_NIVEAUS=['3a','3b','4a','4b','5a','5b','6a','6b','7a','7b','8a','8b','1F','1S','2F'];
function iepNorm(x){ const t=String(x||'').trim().replace(/\s+/g,' '); const m=t.match(/^(op weg naar )?([3-8][ab]|[12][fs])$/i); if(!m) return '';
  return (m[1]?'op weg naar ':'')+(/^[12]/.test(m[2])?m[2].toUpperCase():m[2].toLowerCase()) }
function iepY(niv){ const t=iepNorm(niv); if(!t) return null; const k=t.replace('op weg naar ',''); const g=k.match(/^([3-8])([ab])$/);
  const y=g?(+g[1]-2)-(g[2]==='a'?.5:0):{'1F':5,'1S':6,'2F':8}[k]; return y==null?null:y-(/^op weg/.test(t)?.25:0) }
// het niveau in de app waar een IEP-niveau het best bij past (5a en 5b → Niveau 3, 1F → Niveau 5)
const iepNiv = niv => { const y=iepY(niv); return y==null?0:Math.max(1,Math.min(NIVEAUS.length,Math.ceil(y-1e-9))) };
const iepTekst = r => r&&r.niveau?esc(r.niveau)+(r.score!==''&&r.score!=null?' · '+esc(r.score):''):'–';
function iepVergelijk(app,r){ const n=r&&iepNiv(r.niveau); if(!n||!app) return ''; const d=app-n;
  return d<=-1?`<span class="chip rood" title="Oefent in de app lager dan IEP aangeeft (IEP past bij Niveau ${n})">app lager</span>`:d>=2?`<span class="chip zacht" title="Oefent in de app hoger dan IEP aangeeft (IEP past bij Niveau ${n})">app hoger</span>`:'' }
const momentTijd = m => { const x=String(m||'').match(/^(\d{4})-(\d{2})$/); return x?new Date(+x[1],+x[2]-1,15).getTime():0 };
const momentNaam = m => { const t=momentTijd(m); return t?new Date(t).toLocaleDateString('nl-NL',{month:'short',year:'numeric'}):esc(m) };
function standaardMoment(){ const d=new Date(), j=d.getFullYear(), m=d.getMonth()+1; return m>=6?j+'-06':m>=1&&m<2?(j-1)+'-06':j+'-01' }

let IEPS={klas:'',moment:''};
function docIep(klas){ const d=DOC.data; IEPS.klas=klas!==undefined?klas:(DOC.klas||(d.klassen.length===1?d.klassen[0]:'')); IEPS.moment=IEPS.moment||standaardMoment(); go('iepInvoer') }
const iepLl = () => DOC.data.leerlingen.filter(l=>l.Klas===IEPS.klas).sort((a,b)=>String(a['Leerling-ID']).localeCompare(String(b['Leerling-ID'])));
SCHERMEN.iepInvoer=function(){
  const d=DOC.data; if(!d) return SCHERMEN.docentLogin();
  const kop=`<div class="top"><button class="terug" onclick="go('docent')">← Klassenoverzicht</button><h1>IEP-resultaten${IEPS.klas?' · '+esc(IEPS.klas):''}</h1></div>`;
  const kies=`<div class="nivkeuze klassen">${d.klassen.map(k=>`<button class="${IEPS.klas===k?'aan':''}" onclick="docIep('${esc(k)}')">${esc(k)}</button>`).join('')}</div>`;
  if(!IEPS.klas) return `<div class="wrap">${kop}<p>Kies eerst een groep.</p>${kies}</div>`;
  const ll=iepLl(), oud=!d.demo&&!d.lokaal&&!d.iep;
  return `<div class="wrap">${kop}${kies}
   <div class="kaart" style="margin:14px 0"><p style="margin-top:0">Neem de rekenresultaten van de IEP-toets over: het <b>niveau</b> (bijvoorbeeld 5a, 6b, 1F of "op weg naar 5b") en de <b>ontwikkelscore</b>. Je vindt ze in het IEP-groepsoverzicht. IEP heeft geen koppeling met andere programma's, daarom gaat het zo. Alleen het nummer van de leerling gaat naar de server, geen naam.</p>
   <p class="klein zacht">De app gebruikt het IEP-niveau om te laten zien of een leerling in de app op het goede niveau oefent, om werkbladen aan te vullen en voor de voortgangsgrafiek.</p>
   ${oud?'<p class="klein" style="color:var(--fout)">De server is nog niet bijgewerkt voor IEP. Plak de nieuwe server/Code.gs in Apps Script (Nieuwe versie).</p>':''}
   <label class="label" for="iepMoment">Toetsmoment</label><input type="month" id="iepMoment" value="${esc(IEPS.moment)}" onchange="IEPS.moment=this.value" style="max-width:220px">
   <details style="margin-top:12px"><summary><b>Plakken uit Excel</b></summary><p class="klein zacht">Eén leerling per regel: nummer, niveau, ontwikkelscore. Bijvoorbeeld <code>3	5b	48</code>. Het nummer is het nummer van het codekaartje.</p><textarea id="iepPlak" rows="5" style="width:100%" placeholder="1	5a	41&#10;2	op weg naar 5b	45"></textarea><div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="iepPlakken()">Overnemen in de tabel</button></div></details></div>
   <datalist id="iepLijst">${IEP_NIVEAUS.map(x=>`<option value="${x}">`).join('')}${IEP_NIVEAUS.slice(0,12).map(x=>`<option value="op weg naar ${x}">`).join('')}</datalist>
   <div class="kaart tabelwrap"><table class="ieptabel"><thead><tr><th>Leerling</th><th>Niveau in de app</th><th>Laatste IEP</th><th>IEP-niveau</th><th>Ontwikkelscore</th></tr></thead><tbody>
   ${ll.map((l,i)=>{ const r=l.IEP&&l.IEP.moment===IEPS.moment?l.IEP:null; return `<tr><td><b>${esc(l.Naam)}</b><br><small class="zacht">${esc(l['Leerling-ID'])}</small></td><td>${l['Huidig niveau']||'–'}</td><td>${l.IEP?iepTekst(l.IEP)+' <small class="zacht">('+momentNaam(l.IEP.moment)+')</small>':'–'}</td>
     <td><input id="iepN-${i}" list="iepLijst" value="${r?esc(r.niveau):''}" data-oud="${r?1:''}" style="width:150px" autocomplete="off" aria-label="IEP-niveau ${esc(l.Naam)}"></td><td><input id="iepS-${i}" type="number" min="0" max="150" value="${r&&r.score!==''?esc(r.score):''}" style="width:90px" aria-label="Ontwikkelscore ${esc(l.Naam)}"></td></tr>` }).join('')||'<tr><td colspan="5" class="zacht">Nog geen leerlingen in deze groep.</td></tr>'}
   </tbody></table></div>
   <div class="voet" style="justify-content:flex-start"><button class="knop vol" id="iepOpslaan" onclick="iepOpslaan()">Opslaan</button><button class="knop zacht" onclick="go('docent')">Annuleren</button></div></div>`;
};
// nummer → rij: "3", "nr 3", "G5-03" of het hele leerling-ID
function iepPlakken(){
  const ll=iepLl(); let n=0, mis=[];
  String($('#iepPlak').value||'').split(/\r?\n/).map(r=>r.trim()).filter(r=>r).forEach(r=>{
    const delen=r.split(/\t|;|,(?!\d)/).map(x=>x.trim()).filter(x=>x!==''); if(delen.length<2){ mis.push(r); return }
    const wie=delen[0].toUpperCase(), nr=(wie.match(/(\d{1,2})$/)||[])[1];
    const i=ll.findIndex(l=>String(l['Leerling-ID']).toUpperCase()===wie||(nr&&+String(l['Leerling-ID']).split('-').pop()===+nr&&/^\D*\d{1,2}$/.test(wie.replace(/^G\d-/,''))));
    const niv=delen.slice(1).find(x=>iepNorm(x)), sc=delen.slice(1).find(x=>/^\d{1,3}$/.test(x)&&!iepNorm(x));
    if(i<0||(!niv&&!sc)){ mis.push(r); return }
    if(niv) $('#iepN-'+i).value=iepNorm(niv); if(sc) $('#iepS-'+i).value=sc; n++ });
  melding(`${n} leerling${n===1?'':'en'} overgenomen.${mis.length?' Niet herkend: '+mis.slice(0,4).map(esc).join(' | '):''} Controleer de tabel en kies Opslaan.`,mis.length?9000:4000);
}
async function iepOpslaan(){
  const ll=iepLl(), moment=$('#iepMoment').value; if(!/^\d{4}-\d{2}$/.test(moment)) return melding('Kies het toetsmoment (maand en jaar).');
  const rijen=[], fout=[];
  ll.forEach((l,i)=>{ const nv=$('#iepN-'+i).value.trim(), sc=$('#iepS-'+i).value.trim(), oud=$('#iepN-'+i).dataset.oud;
    if(nv&&!iepNorm(nv)) fout.push(esc(l.Naam)+': '+esc(nv));
    if(nv||sc||oud) rijen.push({id:l['Leerling-ID'],moment,onderdeel:'Rekenen',niveau:iepNorm(nv),score:sc===''?'':+sc}) });
  if(fout.length) return melding('Onbekend niveau bij '+fout.join(', ')+'. Gebruik bijvoorbeeld 5a, 6b, 1F of "op weg naar 5b".',8000);
  if(!rijen.length) return melding('Er is nog niets ingevuld.');
  if(DOC.data.demo){ rijen.forEach(r=>{ const l=DOC.data.leerlingen.find(x=>x['Leerling-ID']===r.id); if(l) l.IEP=r.niveau||r.score!==''?r:null }); melding('Opgeslagen (alleen in deze demo).'); return go('docent') }
  try{ const j=await api('iep',{docentcode:DOC.code,rijen}); IEPS.moment=moment; melding(j.bewaard+' resultaten opgeslagen.'); await docentVernieuw() }catch(e){ melding(esc(e.message)) }
}

// ---------- voortgangsgrafiek: het niveau in de app over de tijd, met de IEP-resultaten erbij ----------
const groeiNu = () => S&&S.niv?Math.round((S.niv-1+nivB(S.niv)/100)*100)/100:0;
// punten uit de staat van de leerling (aanroepen binnen metStaat)
function groeiPunten(){ const p=[];
  if(S.plaatsing&&S.plaatsing.tijd) p.push({t:S.plaatsing.tijd,y:S.plaatsing.niv-1,s:'Instaptoets: start op Niveau '+S.plaatsing.niv});
  Object.entries(S.diplomas||{}).forEach(([n,d])=>{ if(d&&d.tijd) p.push({t:d.tijd,y:+n,s:'Toets Niveau '+n+' gehaald'}) });
  Object.entries(S.gr||{}).forEach(([w,g])=>{ if(g&&g.u&&typeof g.y==='number') p.push({t:g.u,y:g.y,s:'Week '+(w.split('-W')[1]||w)}) });
  if(S.niv) p.push({t:Math.max(S.upd||0,...p.map(x=>x.t)),y:groeiNu(),s:'Nu: Niveau '+S.niv+', '+nivB(S.niv)+'% af'});
  return p.sort((a,b)=>a.t-b.t) }
function voortgangSvg(app,iep){
  const ip=(iep||[]).filter(r=>(r.onderdeel||'Rekenen')==='Rekenen'&&iepY(r.niveau)!=null&&momentTijd(r.moment)).map(r=>({t:momentTijd(r.moment),y:iepY(r.niveau),s:'IEP '+momentNaam(r.moment)+': '+r.niveau+(r.score!==''&&r.score!=null?' (ontwikkelscore '+r.score+')':'')}));
  const alle=app.concat(ip); if(!alle.length) return '<p class="zacht klein">Nog geen gegevens: de grafiek verschijnt na de instaptoets.</p>';
  const W=680,H=270,L=118,R=14,T=12,B=34;
  let t0=Math.min(...alle.map(p=>p.t)), t1=Math.max(Date.now(),...alle.map(p=>p.t)); if(t1-t0<60*DAG) t0=t1-60*DAG;
  const y0=Math.max(0,Math.floor(Math.min(...alle.map(p=>p.y))-.01)), y1=Math.min(NIVEAUS.length,Math.max(y0+2,Math.ceil(Math.max(...alle.map(p=>p.y))+.01)));
  const X=t=>L+(W-L-R)*(t-t0)/(t1-t0), Y=y=>T+(H-T-B)*(1-(y-y0)/(y1-y0));
  let o='';
  for(let k=y0;k<y1;k++){ const nv=NIVEAUS[k]; o+=`<rect x="${L}" y="${Y(k+1).toFixed(1)}" width="${W-L-R}" height="${(Y(k)-Y(k+1)).toFixed(1)}" fill="${k%2?'var(--bg)':'transparent'}"/><text x="${L-8}" y="${((Y(k)+Y(k+1))/2+4).toFixed(1)}" text-anchor="end" class="vg-as">N${nv.n} · ${esc(nv.ref)}</text>` }
  for(let k=y0;k<=y1;k++) o+=`<line x1="${L}" x2="${W-R}" y1="${Y(k).toFixed(1)}" y2="${Y(k).toFixed(1)}" stroke="var(--lijn)"/>`;
  // maanden op de x-as
  const maanden=Math.round((t1-t0)/(30.4*DAG)), stap=maanden>20?3:maanden>10?2:1; const d=new Date(t0); d.setDate(1); d.setMonth(d.getMonth()+1);
  for(let i=0;d.getTime()<=t1&&i<60;i++,d.setMonth(d.getMonth()+1)){ if(d.getMonth()%stap) continue; const x=X(d.getTime());
    o+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${T}" y2="${H-B+4}" stroke="var(--lijn)" stroke-dasharray="2 3"/><text x="${x.toFixed(1)}" y="${H-B+18}" text-anchor="middle" class="vg-as">${d.toLocaleDateString('nl-NL',{month:'short'})}${d.getMonth()===0||i===0?' '+String(d.getFullYear()).slice(2):''}</text>` }
  const lijn=(p,k,vorm)=>p.length?`<polyline points="${p.map(q=>X(q.t).toFixed(1)+','+Y(q.y).toFixed(1)).join(' ')}" fill="none" stroke="${k}" stroke-width="2.5" stroke-linejoin="round"/>`+p.map(q=>{ const x=X(q.t).toFixed(1), y=Y(q.y).toFixed(1);
    return (vorm==='vierkant'?`<rect x="${x-5}" y="${y-5}" width="10" height="10" fill="${k}">`:`<circle cx="${x}" cy="${y}" r="4.5" fill="${k}">`)+`<title>${esc(datumKort(q.t))}: ${esc(q.s)}</title>`+(vorm==='vierkant'?'</rect>':'</circle>') }).join(''):'';
  o+=lijn(app,'var(--acc)','rond')+lijn(ip,'var(--ink)','vierkant');
  return `<svg class="vgrafiek" viewBox="0 0 ${W} ${H}" role="img" aria-label="Voortgangsgrafiek: niveau in de app${ip.length?' en IEP-resultaten':''} over de tijd">${o}</svg>
   <div class="legenda"><span><i style="background:var(--acc)"></i>Rekenen op Niveau</span>${ip.length?'<span><i style="background:var(--ink)"></i>IEP rekenen (omgerekend)</span>':''}</div>`;
}
function voortgangKaartHtml(j){
  const iep=(j.iep||[]).filter(r=>(r.onderdeel||'Rekenen')==='Rekenen'), laatst=iep[iep.length-1];
  return `<div class="kaart" style="margin:16px 0"><h3 class="kaartkop">Voortgangsgrafiek</h3>
   <p class="klein zacht" style="margin:0 0 8px">Het niveau in de app over de tijd (een stap omhoog = een niveau verder). De IEP-resultaten staan erbij, omgerekend naar dezelfde schaal: 5a is halverwege groep 5, 5b eind groep 5 (= eind Niveau 3). Beweeg over een punt voor de details.</p>
   ${voortgangSvg(groeiPunten(),iep)}
   ${iep.length?`<div class="tabelwrap" style="margin-top:10px"><table><thead><tr><th>IEP rekenen</th>${iep.map(r=>`<th>${momentNaam(r.moment)}</th>`).join('')}</tr></thead><tbody><tr><td>Niveau</td>${iep.map(r=>`<td><b>${esc(r.niveau||'–')}</b></td>`).join('')}</tr><tr><td>Ontwikkelscore</td>${iep.map(r=>`<td>${r.score===''||r.score==null?'–':esc(r.score)}</td>`).join('')}</tr><tr><td>Past bij</td>${iep.map(r=>`<td>${iepNiv(r.niveau)?'Niveau '+iepNiv(r.niveau):'–'}</td>`).join('')}</tr></tbody></table></div>
     ${laatst&&S.niv&&iepNiv(laatst.niveau)&&S.niv<iepNiv(laatst.niveau)?`<p class="klein" style="margin-bottom:0"><b>Let op:</b> deze leerling oefent in de app op Niveau ${S.niv}, maar het laatste IEP-resultaat (${esc(laatst.niveau)}) past bij Niveau ${iepNiv(laatst.niveau)}. Bekijk of de leerling te laag zit of in de app nog gaten dicht.</p>`:''}`
    :'<p class="klein zacht" style="margin-bottom:0">Nog geen IEP-resultaten. Voer ze in via <b>IEP</b> in het klassenoverzicht.</p>'}</div>`;
}

// ---------- werkbladen ----------
let WB={klas:'',data:null,kies:null,modus:'leerling',per:4,doelen:3,voorbeeld:true,antw:true,opIep:false,enkel:false};
// wat een werkblad nodig heeft uit de staat: open fouten (eerst "zeker én fout") en zwakke leerdoelen (zelfde regels als werkbladKern_ in Code.gs)
function wbKern(st){
  const fb=Object.entries(st.fb||{}).filter(([k,f])=>f&&!f.opgelost).sort((a,b)=>((b[1].zf?1:0)-(a[1].zf?1:0))||((b[1].keer||1)-(a[1].keer||1))).slice(0,12).map(([k,f])=>({k,keer:f.keer||1,zf:f.zf?1:0}));
  const zwak=Object.entries(st.ld||{}).map(([id,x])=>({id,b:Math.round(+(x&&x.b)||0),n:+(x&&x.n)||0})).filter(x=>x.n>0&&x.b<60).sort((a,b)=>a.b-b.b).slice(0,12).map(x=>({id:x.id,b:x.b}));
  return {niv:+st.niv||0,fb,zwak} }
const wbBruikbaar = ld => !!(ld&&ld.vraag&&(ld.antw||ld.opties)&&!ld.oefen);
// welke leerdoelen op het werkblad van één leerling komen, met de reden
function wbDoelen(x,max){ const uit=[]; const add=(id,soort,extra)=>{ if(uit.length<max&&wbBruikbaar(LD[id])&&!uit.some(u=>u.id===id)) uit.push(Object.assign({id,soort},extra||{})) };
  (x.fb||[]).forEach(f=>add(f.k,f.zf?'zeker':'fout',{keer:f.keer}));
  (x.zwak||[]).forEach(z=>add(z.id,'zwak',{b:z.b}));
  const n=(WB.opIep&&x.iep&&iepNiv(x.iep.niveau))||x.niv||(x.iep&&iepNiv(x.iep.niveau))||startNiveau(x.klas)||1;
  const r=RNG(String(x.id).split('').reduce((s,c)=>s*31+c.charCodeAt(0)>>>0,7)+Math.floor(Date.now()/DAG));
  r.shuffle(ldsVan(n).filter(l=>wbBruikbaar(l))).forEach(l=>add(l.id,'niveau',{niv:n}));
  return uit }
const WB_REDEN={zeker:'zeker van het antwoord, maar fout',fout:'fout gemaakt',zwak:'gaat nog niet goed',niveau:'aanvulling op niveau'};
function wbGroepDoelen(lijst,max){ const tel={};
  lijst.forEach(x=>{ (x.fb||[]).forEach(f=>{ const t=tel[f.k]=tel[f.k]||{p:0,wie:new Set()}; t.p+=2+(f.zf?1:0); t.wie.add(x.id) }); (x.zwak||[]).forEach(z=>{ const t=tel[z.id]=tel[z.id]||{p:0,wie:new Set()}; t.p+=1; t.wie.add(x.id) }) });
  const top=Object.entries(tel).filter(([k])=>wbBruikbaar(LD[k])).sort((a,b)=>b[1].wie.size-a[1].wie.size||b[1].p-a[1].p).slice(0,max).map(([id,t])=>({id,soort:'groep',wie:t.wie.size}));
  if(top.length<max){ const n=Math.round(lijst.reduce((s,x)=>s+(x.niv||0),0)/Math.max(1,lijst.filter(x=>x.niv).length))||1; ldsVan(n).filter(wbBruikbaar).forEach(l=>{ if(top.length<max&&!top.some(t=>t.id===l.id)) top.push({id:l.id,soort:'niveau',niv:n}) }) }
  return top }
function wbItem(id){ const ld=LD[id]; const it=maakItem(id,{trede:3,vorm:ld.opties?'mc':'open',bron:'werkblad'});
  const juist=it.vorm==='mc'?(()=>{ const i=it.opties.findIndex(o=>o.goed); return 'ABCD'[i]+' ('+String(it.opties[i].t).replace(/<[^>]+>/g,'')+')' })():antwTekst(ld,it.v);
  return Object.assign(it,{juist:String(juist).replace(/<[^>]+>/g,'')}) }
const wbSchoon = h => String(h||'').replace(/\son\w+="[^"]*"/g,'').replace(/<(input|button|select|textarea)\b[^>]*>/g,'_____');
function wbOpgaveHtml(it,nr){ const e=it.eenheid;
  return `<div class="wb-opg"><span class="wb-nr">${nr}</span><div><div class="wb-vraag">${wbSchoon(it.vraag)}</div>${it.fig?`<div class="figuur wb-fig">${wbSchoon(it.fig)}</div>`:''}
   ${it.vorm==='mc'?`<ol type="A" class="wb-mc">${it.opties.map(o=>`<li><span class="wb-hokje"></span>${wbSchoon(o.t)}</li>`).join('')}</ol>`:`<div class="wb-lijn">Antwoord: ${e==='€'?'€ ':''}<span></span>${e&&e!=='€'?' '+esc(e):''}</div>`}</div></div>` }
function wbVoorbeeldHtml(it){ let u=''; try{ u=uitwerkingHtml(it) }catch(e){ u='' } if(!u) return '';
  return `<div class="wb-vb"><span class="eyebrow">Voorbeeld</span><div class="wb-vraag">${wbSchoon(it.vraag)}</div>${it.fig?`<div class="figuur wb-fig">${wbSchoon(it.fig)}</div>`:''}${wbSchoon(u)}<p class="klein" style="margin:4px 0 0"><b>Antwoord: ${esc(it.juist)}</b></p></div>` }
// één werkblad (A4): kop, per leerdoel een voorbeeld en opgaven; geeft ook de antwoorden terug
function wbBlad(titel,sub,doelen){ let nr=0; const antw=[];
  const delen=doelen.map((d,i)=>{ const ld=LD[d.id]; let vb='';
    if(WB.voorbeeld&&ld.stappen){ try{ vb=wbVoorbeeldHtml(wbItem(d.id)) }catch(e){ vb='' } }
    const its=[]; for(let k=0;k<WB.per;k++){ try{ its.push(wbItem(d.id)) }catch(e){} }
    const html=its.map(it=>{ nr++; antw.push(nr+'. '+it.juist); return wbOpgaveHtml(it,nr) }).join('');
    return `<div class="wb-deel"><h3>${i+1}. ${esc(ld.naam)} <small>Niveau ${ld.niv}</small></h3>${vb}<div class="wb-opgaven">${html}</div></div>` }).join('');
  return {html:`<section class="werkblad"><div class="wb-kop"><div><b>Rekenen op <span>Niveau</span></b><small>Werkblad</small></div><div class="wb-wie"><b>${esc(titel)}</b>${sub?'<br><small>'+esc(sub)+'</small>':''}</div><div class="wb-naam">Naam: <span></span><br><small>Datum: ${new Date().toLocaleDateString('nl-NL')}</small></div></div>
    <p class="wb-intro">${WB.voorbeeld?'Lees eerst het voorbeeld. Maak daarna de opgaven. ':'Maak de opgaven. '}Schrijf je berekening ernaast of eronder.</p>${delen||'<p>Geen opgaven gevonden.</p>'}</section>`,antw} }
async function docWerkbladen(klas){
  const d=DOC.data; klas=klas!==undefined?klas:(DOC.klas||(d.klassen.length===1||d.lokaal?d.klassen.find(k=>d.leerlingen.some(l=>l.Klas===k))||'':''));
  WB.klas=klas; WB.data=null; WB.enkel=false;
  if(klas) try{ melding('Gegevens ophalen…',1500); WB.data=await wbLaad(klas) }catch(e){ return melding(esc(e.message)) }
  WB.kies=new Set((WB.data||[]).map(x=>x.id)); go('werkbladen') }
function docWerkbladLeerling(){ const j=DOC.detail; const iep=(j.iep||[]).filter(r=>(r.onderdeel||'Rekenen')==='Rekenen');
  WB.data=[Object.assign({id:j.leerling.id,naam:j.leerling.naam,klas:j.leerling.klas,iep:iep[iep.length-1]||null},wbKern(j.staat||{}))]; WB.klas=j.leerling.klas; WB.kies=new Set([j.leerling.id]); WB.enkel=true; WB.modus='leerling'; go('werkbladen') }
async function wbLaad(klas){
  const d=DOC.data, ll=d.leerlingen.filter(l=>l.Klas===klas);
  if(d.demo) return ll.map(l=>Object.assign({id:l['Leerling-ID'],naam:l.Naam,klas:l.Klas,iep:l.IEP||null},wbKern(demoStaat(l))));
  if(d.lokaal) return S&&S.klas===klas?[Object.assign({id:S.id,naam:S.naam,klas:S.klas,iep:null},wbKern(S))]:[];
  try{ return (await api('werkbladdata',{docentcode:DOC.code,klas})).leerlingen }
  catch(e){ if(serverVersie>=8) throw e }
  // oudere server: leerling voor leerling ophalen
  const uit=[]; for(const l of ll){ const j=await api('leerling',{docentcode:DOC.code,id:l['Leerling-ID']}); uit.push(Object.assign({id:l['Leerling-ID'],naam:l.Naam,klas:l.Klas,iep:l.IEP||null},wbKern(j.staat||{}))) } return uit;
}
SCHERMEN.werkbladen=function(){
  const d=DOC.data; if(!d) return SCHERMEN.docentLogin();
  const terug=WB.enkel?`<button class="terug" onclick="go('docentLeerling')">← ${esc((DOC.detail||{leerling:{}}).leerling.naam||'Leerling')}</button>`:`<button class="terug" onclick="go('docent')">← Klassenoverzicht</button>`;
  const kop=`<div class="top">${terug}<h1>Werkbladen${WB.klas?' · '+esc(WB.klas):''}</h1></div>`;
  const kies=WB.enkel?'':`<div class="nivkeuze klassen">${d.klassen.map(k=>`<button class="${WB.klas===k?'aan':''}" onclick="docWerkbladen('${esc(k)}')">${esc(k)}</button>`).join('')}</div>`;
  if(!WB.data) return `<div class="wrap">${kop}<p>Kies een groep.</p>${kies}</div>`;
  const lijst=WB.data.filter(x=>WB.kies.has(x.id)), heeftIep=WB.data.some(x=>x.iep);
  const opt=(naam,waarden,huidig,label)=>`<label class="klein">${label} <select onchange="WB.${naam}=+this.value;go('werkbladen')">${waarden.map(v=>`<option ${v===huidig?'selected':''}>${v}</option>`).join('')}</select></label>`;
  const vink=(naam,label)=>`<label class="klein"><input type="checkbox" ${WB[naam]?'checked':''} onchange="WB.${naam}=this.checked;go('werkbladen')"> ${label}</label>`;
  // de bladen zelf
  let bladen='', antw=[];
  if(WB.modus==='groep'&&!WB.enkel){ const b=wbBlad(WB.klas,`Oefenblad voor de groep (${lijst.length} leerlingen)`,wbGroepDoelen(lijst,WB.doelen)); bladen=b.html; antw.push({wie:WB.klas,doelen:wbGroepDoelen(lijst,WB.doelen),a:b.antw}) }
  else lijst.forEach(x=>{ const doelen=wbDoelen(x,WB.doelen); const b=wbBlad(x.naam,x.klas+(x.niv?' · Niveau '+x.niv:'')+(x.iep&&x.iep.niveau?' · IEP '+x.iep.niveau:''),doelen); bladen+=b.html; antw.push({wie:x.naam,doelen,a:b.antw}) });
  const antwBlad=WB.antw&&antw.length?`<section class="werkblad wb-antwoorden"><div class="wb-kop"><div><b>Rekenen op <span>Niveau</span></b><small>Antwoorden</small></div><div class="wb-wie"><b>Voor de leerkracht</b><br><small>${esc(WB.klas)} · ${new Date().toLocaleDateString('nl-NL')}</small></div></div>
    ${antw.map(x=>`<div class="wb-antw"><b>${esc(x.wie)}</b> <small class="zacht">${x.doelen.map(dl=>esc(LD[dl.id].naam)+' ('+(dl.soort==='groep'?dl.wie+' leerl.':WB_REDEN[dl.soort])+')').join(' · ')}</small><br>${x.a.map(esc).join(' &nbsp; ')}</div>`).join('')}</section>`:'';
  return `<div class="wrap geenprint">${kop}${kies}
   <div class="kaart" style="margin:14px 0"><p style="margin-top:0">${WB.enkel?'Een werkblad met de onderdelen waar deze leerling op vastloopt':'Werkbladen met de onderdelen waar leerlingen op vastlopen'}: eerst de fouten waarbij ze zeker waren van hun antwoord, dan andere open fouten, dan leerdoelen die nog niet goed gaan. Is dat te weinig, dan vult de app aan met leerdoelen van het niveau. Elke keer dat je dit scherm opent, krijg je nieuwe getallen.</p>
    ${WB.enkel?'':`<div class="nivkeuze" style="margin:6px 0 10px"><button class="${WB.modus==='leerling'?'aan':''}" onclick="WB.modus='leerling';go('werkbladen')">Eigen werkblad per leerling</button><button class="${WB.modus==='groep'?'aan':''}" onclick="WB.modus='groep';go('werkbladen')">Eén werkblad voor de groep</button></div>`}
    <div class="wb-opties">${opt('doelen',[1,2,3,4,5],WB.doelen,'Onderdelen per blad')}${opt('per',[2,3,4,6,8],WB.per,'Opgaven per onderdeel')}${vink('voorbeeld','Met uitgewerkt voorbeeld')}${vink('antw','Antwoordblad erbij')}${heeftIep?vink('opIep','Aanvullen op IEP-niveau'):''}</div>
    <div class="voet" style="justify-content:flex-start"><button class="knop vol" onclick="window.print()" ${lijst.length?'':'disabled'}>Afdrukken (${WB.modus==='groep'&&!WB.enkel?1:lijst.length} werkblad${(WB.modus==='groep'&&!WB.enkel?1:lijst.length)===1?'':'en'}${WB.antw?' + antwoorden':''})</button><button class="knop zacht" onclick="go('werkbladen')">Nieuwe getallen</button></div></div>
   ${WB.enkel?'':`<h2 class="sectie">Waar lopen ze vast?</h2><div class="kaart tabelwrap"><table><thead><tr><th><input type="checkbox" aria-label="Iedereen" ${lijst.length===WB.data.length?'checked':''} onchange="WB.kies=new Set(this.checked?WB.data.map(x=>x.id):[]);go('werkbladen')"></th><th>Leerling</th><th>Niveau</th><th>IEP</th><th>Onderdelen op het werkblad</th></tr></thead><tbody>
    ${WB.data.map(x=>`<tr><td><input type="checkbox" ${WB.kies.has(x.id)?'checked':''} aria-label="${esc(x.naam)}" onchange="WB.kies[this.checked?'add':'delete']('${esc(x.id)}');go('werkbladen')"></td><td><b>${esc(x.naam)}</b></td><td>${x.niv||'–'}</td><td>${iepTekst(x.iep)} ${iepVergelijk(x.niv,x.iep)}</td><td class="klein">${wbDoelen(x,WB.doelen).map(dl=>`<span class="chip ${dl.soort==='zeker'?'rood':dl.soort==='niveau'?'zacht':''}" title="${esc(WB_REDEN[dl.soort])}">${esc(LD[dl.id].naam)}</span>`).join(' ')||'<span class="zacht">nog geen gegevens</span>'}</td></tr>`).join('')||'<tr><td colspan="5" class="zacht">Nog geen leerlingen in deze groep.</td></tr>'}
   </tbody></table></div><p class="klein zacht">Rood = zeker van het antwoord, maar fout (hardnekkige denkfout). Grijs = aanvulling op niveau.</p>`}
   <h2 class="sectie">Voorbeeld van de afdruk</h2></div>
   <div class="wb-print">${bladen}${antwBlad}</div>`;
};

// ---------- demo: verzonnen voortgang voor een verzonnen leerling (presentatie) ----------
function demoStaat(l){
  let z=String(l['Leerling-ID']).split('').reduce((s,c)=>(s*31+c.charCodeAt(0))%233280,5); const rnd=()=>(z=(z*9301+49297)%233280)/233280;
  const niv=+l['Huidig niveau']||1, st=nieuweStaat(), nu=Date.now(), start=nu-16*7*DAG; st.id=l['Leerling-ID']; st.naam=l.Naam; st.klas=l.Klas; st.niv=niv; st.max=niv; st.aantal=+l['Opgaven gemaakt']||0; st.upd=nu;
  const p=niv; st.plaatsing={niv:p,tijd:start,vragen:20,goed:12};
  LDS.filter(x=>x.niv<niv).forEach(x=>{ st.ld[x.id]={b:80+Math.round(rnd()*20),n:6,tr:3,rij:0,frij:0,l:nu,u:nu} });
  LDS.filter(x=>x.niv===niv).forEach(x=>{ const b=Math.round(rnd()*100); st.ld[x.id]={b,n:b?3+Math.round(rnd()*8):0,tr:3,rij:0,frij:0,l:nu,u:nu} });
  const zwak=LDS.filter(x=>x.niv===niv&&wbBruikbaar(x)&&st.ld[x.id].n&&st.ld[x.id].b<55);
  zwak.slice(0,2+Math.floor(rnd()*3)).forEach((x,i)=>{ st.fb[x.id]={keer:1+Math.floor(rnd()*3),zf:i===0&&rnd()<.5,gegeven:'',juist:'',rij:0,nodig:3,niv} });
  // groeilijn: per week een stukje verder, met een niveau omhoog na de toets
  const eindY=metStaat(st,()=>groeiNu());
  for(let w=1;w<=15;w++){ const t=start+w*7*DAG, f=w/15; const y=Math.round(((p-1)+(eindY-(p-1))*f+(rnd()-.5)*.08)*100)/100; st.gr[weekId(new Date(t))]={y:Math.min(y,eindY),u:t} }
  return st }
function demoIep(l){ const g=+String(l.Klas).split(' ')[1]||5; let z=String(l['Leerling-ID']).split('').reduce((s,c)=>(s*17+c.charCodeAt(0))%233280,3); const rnd=()=>(z=(z*9301+49297)%233280)/233280;
  const nu=new Date(), Y=nu.getMonth()>=6?nu.getFullYear():nu.getFullYear()-1, rel=Math.max(-1,Math.min(1,(+l['Huidig niveau']||g-2)-(g-2)));
  return [[Y-1,'-06',g-2,'b'],[Y,'-01',g-1,'a'],[Y,'-06',g-1,'b']].filter(x=>x[2]+rel>=3).map(([j,m,gr,ab])=>{ const n=Math.min(8,gr+rel)+ab, w=rnd()<.2?'op weg naar ':'';
    return {moment:j+m,onderdeel:'Rekenen',niveau:w+n,score:Math.round(iepY(w+n)*11+4+rnd()*5)} }) }

// ===== Ouderoverzicht: wekelijks rapportje (sterk, moeite, tip voor thuis), te printen of te delen =====
// Gebruikt alleen wat al op het apparaat staat; er worden geen nieuwe persoonsgegevens verzameld.
const THUISTIP = {
  getalbegrip:['Tel samen dingen in huis: traptreden, knopen, auto\'s op straat. Tel ook terug en met sprongen van 2, 5 of 10.','Laat getallen op de kassabon of het nieuws hardop lezen en afronden: "ongeveer hoeveel is dat?"'],
  bewerkingen:['Speel een dobbelspel: gooi twee stenen en tel op of trek af. Wie het eerst het antwoord zegt, wint.','Reken boodschappen uit het hoofd uit: twee pakken van € 1,79, hoeveel samen? Eerst schatten, dan precies.'],
  breuken:['Verdeel samen een pizza of een reep: wat is de helft, een kwart, een derde? Wie krijgt meer?','Gebruik een maatbeker bij het bakken: hoeveel keer past ¼ liter in 1 liter?'],
  komma:['Lees prijzen samen: is € 2,50 meer of minder dan € 2,05? Waarom?','Weeg fruit in de winkel: 1,25 kg, hoeveel gram is dat?'],
  negatief:['Kijk samen naar de thermometer of het weerbericht: van −3 naar 4 graden, hoeveel warmer?','Praat over onder en boven nul: een lift met kelderverdiepingen is een mooie getallenlijn.'],
  vtabel:['Bij het koken: het recept is voor 4 personen, wij zijn met 6. Hoeveel van alles? Maak samen een tabelletje.','Vergelijk prijzen: 3 voor € 2 of 5 voor € 3, wat is voordeliger?'],
  schaal:['Zoek samen een route op de kaart en meet met een liniaal: hoeveel kilometer is het echt?','Snelheid in de auto of op de fiets: als we 15 km per uur fietsen, hoe lang doen we over 5 km?'],
  procent:['Kijk naar kortingen in folders: 25% korting op € 40, wat betaal je? Eerst 10% uitrekenen helpt.','Laat zien dat 50% de helft is en 25% een kwart, met een reep of een fles.'],
  pverandering:['Bekijk een prijs die stijgt: van € 2,00 naar € 2,20, hoeveel procent duurder?','Praat over btw op een bonnetje: wat is de prijs zonder btw?'],
  groei:['Spaarrente: als je elk jaar 2% rente krijgt, hoeveel heb je na 3 jaar? Reken het samen jaar voor jaar.','Bespreek groei van een plant of een filmpje dat viraal gaat: steeds een vast aantal erbij, of steeds keer iets?'],
  eenheden:['Meet samen in huis: hoe lang is de tafel in cm en in m? Hoeveel liter past in de emmer?','Weeg ingrediënten bij het bakken en reken om: 0,5 kg is hoeveel gram?'],
  tijd:['Laat je kind de klok kijken bij vaste momenten: hoe lang nog tot het eten? Hoe laat is het over een kwartier?','Gebruik de dienstregeling of een tv-gids: hoe lang duurt de rit of het programma?'],
  oppervlak:['Meet een kamer of een tuin op: hoeveel tegels of vierkante meter zijn het?','Teken op ruitjespapier vormen en tel de hokjes binnen en de rand eromheen.'],
  inhoud:['Vul samen bakjes met water en vergelijk: hoeveel bekers gaan erin?','Reken uit hoeveel liter in een aquarium of zwembadje past: lengte × breedte × hoogte.'],
  meetkunde:['Zoek vormen in huis: waar zie je een rechte hoek, een cirkel, een symmetrische vorm?','Bouw met blokken of lego na wat op een plaatje staat: hoe ziet het eruit van boven?'],
  tabellen:['Lees samen een tabel: de dienstregeling, een sportuitslag of een voedingsetiket.','Hou een week bij hoeveel minuten je kind buiten speelt, en maak er een tabel van.'],
  grafieken:['Teken samen een grafiek van de temperatuur van deze week. Wanneer was het het warmst?','Bekijk een grafiek in de krant of op het nieuws en vraag: wat zie je stijgen of dalen?'],
  formules:['Zoek patronen: 2, 4, 6, 8, wat komt daarna? Of bij een taxi: starttarief plus een bedrag per kilometer.','Maak een eigen regel: "zakgeld = 2 euro plus 50 cent per klusje". Hoeveel bij 5 klusjes?'],
  statistiek:['Bereken samen het gemiddelde van een paar cijfers of van de punten bij een spelletje.','Doe een kleine enquête in de familie en maak er een staafgrafiek van.'],
};
// Wat ouders beter niet doen: scholen leren eerst handig rekenen en met modellen. Een andere manier (vaak het cijferen
// van vroeger) kan verwarren. Per onderdeel één zin, in de taal die scholen ook gebruiken.
const NIET_DOEN = {
  getalbegrip:'Laat het tellen niet over aan de vingers alleen; leg dingen in groepjes van 5 en 10.',
  bewerkingen:'Leer niet meteen onder elkaar rekenen (cijferen) als de school nog hoofdrekenen oefent. Vraag liever: hoe zou jij het in stukjes doen?',
  breuken:'Leer geen trucjes als "kruiselings vermenigvuldigen" zonder plaatje. Teken liever een reep of pizza.',
  komma:'Zeg niet "het langste getal is het grootst": 2,5 is groter dan 2,45.',
  negatief:'Leer geen regel als "min en min is plus" zonder getallenlijn erbij.',
  vtabel:'Reken niet meteen met kruislings vermenigvuldigen. De verhoudingstabel die school gebruikt is overzichtelijker.',
  schaal:'Laat niet alleen de formule onthouden; meet echt op een kaart.',
  procent:'Grijp niet meteen naar de rekenmachine. 10%, 25% en 50% kun je uit het hoofd: dat is de basis.',
  pverandering:'Tel percentages niet zomaar op: 10% erbij en dan 10% eraf is niet hetzelfde als niets.',
  groei:'Gebruik niet alleen de formule; reken eerst een paar jaar stap voor stap uit.',
  eenheden:'Leer niet alleen "komma drie plaatsen opschuiven"; vraag hoeveel gram er in een kilo gaan.',
  tijd:'Kijk niet alleen op de digitale klok; oefen juist ook de wijzerklok.',
  oppervlak:'Laat omtrek en oppervlakte niet door elkaar lopen: omtrek is de rand, oppervlakte is de vloer.',
  inhoud:'Reken niet alleen met formules; vul echt bakjes met water.',
  meetkunde:'Niet voorzeggen hoe het eruitziet; laat het eerst zelf bouwen of tekenen.',
  tabellen:'Lees de tabel niet voor; laat je kind zelf de rij en de kolom zoeken.',
  grafieken:'Vertel niet meteen wat de grafiek betekent; vraag eerst wat er op de assen staat.',
  formules:'Begin niet met letters; eerst in woorden, dan pas een formule.',
  statistiek:'Leer het gemiddelde niet alleen als trucje; vraag wat het betekent.',
};
// In woorden in plaats van percentages: ouders zien inzet en groei, geen cijfer dat zorgen geeft.
const stand = b => b>=80?'stevig':b>=50?'op weg':b>0?'in opbouw':'nog niet geoefend';
function weekBegin(d=new Date()){ const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()); const dn=t.getDay()||7; t.setDate(t.getDate()-dn+1); return t.getTime() }
function ouderData(){
  const wb=weekBegin(); const n=S.niv;
  const geoefend=Object.entries(S.ld).filter(([id,x])=>LD[id]&&(x.u||x.l||0)>=wb).map(([id,x])=>({ld:LD[id],x}));
  const subs={}; geoefend.forEach(({ld,x})=>{ const k=ld.dom+'|'+ld.sub; (subs[k]=subs[k]||{dom:ld.dom,sub:ld.sub,b:[],n:0}).b.push(x.b); subs[k].n+=x.n||0 });
  const lijst=Object.values(subs).map(s=>Object.assign(s,{gem:Math.round(s.b.reduce((a,b)=>a+b,0)/s.b.length)}));
  const sterk=lijst.filter(s=>s.gem>=70).sort((a,b)=>b.gem-a.gem).slice(0,3);
  let moeite=lijst.filter(s=>s.gem<55).sort((a,b)=>a.gem-b.gem).slice(0,3);
  const fbNieuw=fbOpen().filter(([k,f])=>(f.t||0)>=wb);
  if(!moeite.length){ const m={}; fbOpen().forEach(([k])=>{ const l=LD[k]; const key=l.dom+'|'+l.sub; m[key]=m[key]||{dom:l.dom,sub:l.sub,gem:ldS(k).b,b:[],n:0} }); moeite=Object.values(m).slice(0,2) }
  const min=Math.round((S.week&&S.week[weekId()]||0)/60);
  return {n,min,geoefend:geoefend.length,sterk,moeite,fbNieuw:fbNieuw.length,dom:DOMEINEN.map(d=>({d,b:domB(n,d.id)}))};
}
function ouderTekst(o){
  const naam=S.naam.split(' ')[0];
  const r=[`Rekenen op Niveau · weekoverzicht van ${naam} (${S.klas}), week van ${new Date(weekBegin()).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}`,'',
    `Niveau ${o.n}${NIVEAUS[o.n-1]&&NIVEAUS[o.n-1].ref?' ('+NIVEAUS[o.n-1].ref+')':''}. Deze week ${o.min} minuten geoefend aan ${o.geoefend} onderwerpen.`,
    'Per domein: '+o.dom.map(x=>`${x.d.naam}: ${stand(x.b)}`).join(', ')+'.',''];
  r.push('Gaat goed: '+(o.sterk.length?o.sterk.map(s=>subVan(s.dom,s.sub).naam).join(', '):'nog niets duidelijk sterk deze week; meer oefenen helpt.'));
  r.push('Kost nog moeite: '+(o.moeite.length?o.moeite.map(s=>subVan(s.dom,s.sub).naam).join(', '):'niets opvallends.'));
  const tip=o.moeite[0]?THUISTIP[o.moeite[0].sub]:null; if(tip) r.push('','Tip voor thuis: '+tip[S.niv<=6?0:1]);
  const niet=o.moeite[0]?NIET_DOEN[o.moeite[0].sub]:null; if(niet) r.push('Doe liever niet: '+niet);
  return r.join('\n');
}
SCHERMEN.ouders=function(){
  const o=ouderData(), naam=esc(S.naam.split(' ')[0]);
  const tip=o.moeite[0]?THUISTIP[o.moeite[0].sub]:null;
  const chip=s=>`<li><b style="color:${DOM[s.dom].k}">${esc(subVan(s.dom,s.sub).naam)}</b> <span class="zacht">${esc(DOM[s.dom].naam)}</span></li>`;
  const niet=o.moeite[0]?NIET_DOEN[o.moeite[0].sub]:null;
  return `<div class="wrap smal ouders"><div class="top"><h1>Voor ouders</h1><span class="chip">Week van ${new Date(weekBegin()).toLocaleDateString('nl-NL',{day:'numeric',month:'long'})}</span></div>
   <div class="kaart"><p style="margin-top:0">Dit is het weekoverzicht van <b>${naam}</b> (${esc(S.klas)}), nu op <b>niveau ${o.n}</b>${NIVEAUS[o.n-1]&&NIVEAUS[o.n-1].ref?' · '+esc(NIVEAUS[o.n-1].ref):''}.</p>
    <div class="statstrook"><div><b>${o.min}</b><span>minuten deze week</span></div><div><b>${o.geoefend}</b><span>onderwerpen geoefend</span></div><div><b>${o.fbNieuw}</b><span>nieuwe fouten om te herhalen</span></div></div>
    <div style="margin-top:14px">${o.dom.map(x=>`<div class="minirij"><span>${esc(x.d.kort||x.d.naam)}</span>${balk(x.b,x.d.k)}<b>${stand(x.b)}</b></div>`).join('')}</div></div>
   ${ogKaart(naam)}
   <div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--goed)">Gaat goed</span>${o.sterk.length?`<ul class="ouderlijst">${o.sterk.map(chip).join('')}</ul>`:`<p class="zacht">Deze week nog niets duidelijk sterk. Een paar korte oefenmomenten helpen al.</p>`}
    <span class="eyebrow" style="color:var(--fout);display:block;margin-top:14px">Kost nog moeite</span>${o.moeite.length?`<ul class="ouderlijst">${o.moeite.map(chip).join('')}</ul>`:`<p class="zacht">Niets opvallends.</p>`}</div>
   ${tip?`<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Tip voor thuis</span><p>${esc(tip[S.niv<=6?0:1])}</p>${niet?`<p><b>Doe liever niet:</b> ${esc(niet)}</p>`:''}<p class="zacht klein">Kort en vaak werkt beter dan lang: tien minuten per dag is genoeg. Vraag vooral: "Hoe heb je dat bedacht?" Rekent uw kind anders dan u gewend bent? Laat het uitleggen; de school leert vaak eerst een andere, handige manier.</p></div>`:''}
   <p class="zacht klein" style="margin-top:14px">Wat de woorden betekenen: <b>stevig</b> = gaat meestal goed, <b>op weg</b> = gaat steeds beter, <b>in opbouw</b> = net begonnen of nog lastig. Het niveau in de app is een indicatie, geen schooloordeel. Wie ziet wat: de docent ziet de voortgang en fouten van de klas; ouders zien alleen dit overzicht op het apparaat van hun kind.</p>
   <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="window.print()">Printen of als pdf bewaren</button><button class="knop zacht" onclick="ouderKopieer()">Tekst kopiëren</button><button class="knop zacht" onclick="go('home')">Terug</button></div></div>`;
};
function ouderKopieer(){ const t=ouderTekst(ouderData()); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>melding('Gekopieerd. Plak het in een mail of app.')).catch(()=>{ prompt('Kopieer deze tekst:',t) }) }

// ===== Voor ouders: oefentijd per dag (deze week of deze maand) en de groeilijn van het niveau =====
// Alles komt uit wat al op het apparaat staat (S.dag, S.plaatsing, S.diplomas, S.gr); er wordt niets nieuws verzameld.
let OG_MODUS = 'week';
const ogGroeiNu = () => typeof groeiNu === 'function' ? groeiNu() : (S && S.niv ? Math.round((S.niv - 1 + nivB(S.niv) / 100) * 100) / 100 : 0);
const ogSleutel = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function ogDagen(n) {
  const nu = new Date(), l = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() - i); l.push({ d, m: Math.round(((S.dag || {})[ogSleutel(d)] || 0) / 60) }); }
  return l;
}
function ogStaafjes(modus) {
  const n = modus === 'maand' ? 30 : 7, l = ogDagen(n), max = Math.max(15, ...l.map(x => x.m));
  const B = n > 7 ? 10 : 34, G = n > 7 ? 3 : 12, H = 90, W = n * (B + G) - G;
  const label = (x, i) => n === 7 ? x.d.toLocaleDateString('nl-NL', { weekday: 'short' }).replace('.', '') : (x.d.getDay() === 1 || i === n - 1 ? String(x.d.getDate()) : '');
  const o = l.map((x, i) => { const h = x.m ? Math.max(3, Math.round(H * x.m / max)) : 0, X = i * (B + G);
    return `<g><title>${x.d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}: ${x.m} min</title>`
      + `<rect x="${X}" y="${H - h + 14}" width="${B}" height="${Math.max(h, 1)}" rx="${n > 7 ? 2 : 4}" fill="${x.m ? (i === n - 1 ? 'var(--knop)' : 'var(--acc)') : 'var(--lijn)'}"></rect>`
      + (x.m && n === 7 ? `<text x="${X + B / 2}" y="${H - h + 10}" text-anchor="middle" class="og-as">${x.m}</text>` : '')
      + `<text x="${X + B / 2}" y="${H + 30}" text-anchor="middle" class="og-as">${label(x, i)}</text></g>`; }).join('');
  const tot = l.reduce((t, x) => t + x.m, 0), dagen = l.filter(x => x.m).length;
  return `<svg class="og-staaf" viewBox="0 0 ${W} ${H + 36}" role="img" aria-label="Minuten geoefend per dag">${o}</svg>
   <p class="klein" style="margin:4px 0 0"><b>${tot} minuten</b> geoefend, op ${dagen} van de ${n} dagen.${n === 30 ? ' Onder de staafjes staan de maandagen.' : ''}</p>`;
}
function ogGroeiPunten() {
  if (typeof groeiPunten === 'function') return groeiPunten();
  const p = [];
  if (S.plaatsing && S.plaatsing.tijd) p.push({ t: S.plaatsing.tijd, y: S.plaatsing.niv - 1, s: 'Instaptoets: start op Niveau ' + S.plaatsing.niv });
  Object.entries(S.diplomas || {}).forEach(([n, d]) => { if (d && d.tijd) p.push({ t: d.tijd, y: +n, s: 'Toets Niveau ' + n + ' gehaald' }); });
  Object.entries(S.gr || {}).forEach(([w, g]) => { if (g && g.u && typeof g.y === 'number') p.push({ t: g.u, y: g.y, s: 'Week ' + (w.split('-W')[1] || w) }); });
  if (S.niv) p.push({ t: Math.max(Date.now(), ...p.map(x => x.t)), y: ogGroeiNu(), s: 'Nu: Niveau ' + S.niv + ', ' + nivB(S.niv) + '% af' });
  return p.sort((a, b) => a.t - b.t);
}
function ogGroei(naam) {
  const p = ogGroeiPunten(), DAG_MS = 864e5;
  if (p.length < 2 || p[p.length - 1].t - p[0].t < 3 * DAG_MS) return `<p class="zacht">Na een paar dagen oefenen ziet u hier hoe ${esc(naam)} groeit.</p>`;
  const W = 360, H = 190, L = 58, R = 8, T = 8, Bm = 26;
  const t0 = p[0].t, t1 = Math.max(Date.now(), p[p.length - 1].t);
  const y0 = Math.max(0, Math.floor(Math.min(...p.map(q => q.y)))), y1 = Math.max(y0 + 1, Math.ceil(Math.max(...p.map(q => q.y)) + .001));
  const X = t => L + (W - L - R) * (t - t0) / (t1 - t0), Y = y => T + (H - T - Bm) * (1 - (y - y0) / (y1 - y0));
  let o = '';
  for (let k = y0; k < y1; k++) o += `<rect x="${L}" y="${Y(k + 1).toFixed(1)}" width="${W - L - R}" height="${(Y(k) - Y(k + 1)).toFixed(1)}" fill="${k % 2 ? 'var(--lijn)' : 'transparent'}" opacity=".45"></rect><text x="${L - 8}" y="${((Y(k) + Y(k + 1)) / 2 + 4).toFixed(1)}" text-anchor="end" class="og-as">Niveau ${k + 1}</text>`;
  const fmt = t => new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
  o += `<text x="${L}" y="${H - 8}" class="og-as">${fmt(t0)}</text><text x="${W - R}" y="${H - 8}" text-anchor="end" class="og-as">vandaag</text>`;
  o += `<polyline points="${p.map(q => X(q.t).toFixed(1) + ',' + Y(q.y).toFixed(1)).join(' ')}" fill="none" stroke="var(--knop)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"></polyline>`;
  o += p.map(q => `<circle cx="${X(q.t).toFixed(1)}" cy="${Y(q.y).toFixed(1)}" r="4" fill="var(--knop)"><title>${esc(fmt(q.t))}: ${esc(q.s)}</title></circle>`).join('');
  return `<svg class="og-groei" viewBox="0 0 ${W} ${H}" role="img" aria-label="Groeilijn: het niveau van ${esc(naam)} over de tijd">${o}</svg>
   <p class="klein zacht" style="margin:4px 0 0">Een stap omhoog is een niveau verder. Binnen een niveau stijgt de lijn naarmate ${esc(naam)} meer onderwerpen beheerst.</p>`;
}
function ogModus(m) {
  OG_MODUS = m; const el = document.getElementById('ogStaaf'); if (el) el.innerHTML = ogStaafjes(m);
  document.querySelectorAll('.og-knop').forEach(b => b.classList.toggle('aan', b.dataset.m === m));
}
function ogKaart(naam) {
  return `<div class="kaart" style="margin-top:14px"><div class="og-kop"><span class="eyebrow" style="color:var(--knop)">Zo oefende ${esc(naam)}</span>
    <span class="og-wissel"><button class="og-knop${OG_MODUS === 'week' ? ' aan' : ''}" data-m="week" onclick="ogModus('week')">Week</button><button class="og-knop${OG_MODUS === 'maand' ? ' aan' : ''}" data-m="maand" onclick="ogModus('maand')">Maand</button></span></div>
    <div id="ogStaaf">${ogStaafjes(OG_MODUS)}</div></div>
   <div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Zo groeit ${esc(naam)}</span>${ogGroei(naam)}</div>`;
}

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
  SES={soort:'toets',oefentoets:e,titel:'Oefentoets '+e.naam,niv:Math.max(...e.niveaus),herk:null,items,antw:[],res:[],i:0,n:items.length,start:Date.now(),eind:Date.now()+e.min*60000*(extraTijd()?1.5:1)};
  toetsKlokStart(); volgendeItem();
}
const REF_GRENS=70;   // eigen indicatiegrens per referentieniveau (geen officiële cesuur)
let toetsKlokTimer=null;
function toetsKlokStart(){ clearInterval(toetsKlokTimer); toetsKlokTimer=setInterval(toetsKlokTik,1000) }
function toetsKlokTik(){
  if(!SES||!SES.eind){ clearInterval(toetsKlokTimer); return }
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
   <h2>${totaal>=80?'Sterk! Op dit niveau ben je klaar voor de echte toets.':totaal>=60?'Bijna. Oefen nog gericht op je zwakste domein.':'Hier valt nog veel te winnen. Begin bij je zwakste domein.'}</h2>
   <div style="text-align:left;margin:16px auto;max-width:420px">${Object.keys(per).map(d=>`<div class="minirij"><span>${DOM[d].kort}</span>${balk(per[d],DOM[d].k)}<b>${per[d]}%</b></div>`).join('')}</div>
   ${Object.keys(perRef).length?`<div style="text-align:left;margin:16px auto;max-width:420px"><span class="eyebrow">Per referentieniveau</span>${Object.entries(perRef).map(([r,x])=>`<div class="minirij"><span>${r}</span>${balk(x,'var(--knop)')}<b>${x}%</b></div>`).join('')}<p class="zacht klein">${perRef['1S']>=REF_GRENS?'Je beheerst 1F en zit op 1S-niveau.':perRef['1F']>=REF_GRENS?'Je beheerst 1F. Voor 1S valt nog wat te winnen.':'Oefen eerst verder op 1F-niveau.'} Dit is een indicatie: de echte doorstroomtoets maakt geen grens bekend, wij rekenen met ${REF_GRENS}% goed.</p></div>`:''}
   <p class="zacht">${SES.antw.length} opgaven in ${t.duurMin} minuten.</p>
   <div class="voet" style="justify-content:center">${fout?`<button class="knop" onclick="SES.ri=0;toonReview()">Bekijk je fouten</button>`:''}<button class="knop zacht" onclick="go('oefentoets')">Naar oefentoetsen</button></div></div></div>`});
};

// ===== Effectmeting: voormeting en nameting (zelfde opgavesoorten, andere getallen) met rapportage =====
// De voormeting legt vast welke leerdoelen en welk niveau gemeten zijn; de nameting gebruikt precies dezelfde leerdoelen,
// met nieuwe getallen. Zo zijn de twee metingen vergelijkbaar. Geen feedback tijdens de meting, wel een tijdslimiet.
const METING = {n:20, min:30, minDagen:28};
const metingStaat = () => S.meting||{};
function startMeting(soort){
  const m=metingStaat(); let niv, lds;
  if(soort==='Voormeting'){ niv=S.niv; lds=[]; DOMEINEN.forEach(d=>{ const l=shuffle(LDS.filter(x=>x.niv===niv&&x.dom===d.id&&(x.antw||x.opties))); for(let i=0;i<METING.n/4&&l.length;i++) lds.push(l[i%l.length].id) }) }
  else { if(!m.voor){ melding('Maak eerst de voormeting.'); return } niv=m.voor.niv; lds=m.voor.lds }
  const items=lds.map(id=>{ let it=maakItem(id,{trede:3,bron:'toets'}); if(!['open','mc'].includes(it.vorm)) it=maakItem(id,{trede:3,vorm:VAST(it),bron:'toets'}); return it });
  SES={soort:'toets',meting:{id:soort.toLowerCase(),naam:soort,soort,lds},titel:soort+' · niveau '+niv,niv,herk:null,items:geenDrieMc(shuffle(items),'toets'),antw:[],res:[],i:0,n:items.length,start:Date.now(),eind:Date.now()+METING.min*60000*(extraTijd()?1.5:1)};
  toetsKlokStart(); volgendeItem();
}
function metingKlaar(t){
  const m=Object.assign({},metingStaat()); const reg={tijd:t.tijd,niv:t.niveau,totaal:t.totaal,per:t.perDomein,lds:SES.meting.lds};
  if(t.soort==='Voormeting') m.voor=reg; else m.na=reg; S.meting=m; bewaar();
  go('meting');
}
SCHERMEN.meting=function(){
  const m=metingStaat(), dagen=m.voor?Math.floor((Date.now()-m.voor.tijd)/864e5):0;
  const rij=(x,l)=>x?`<div class="minirij"><span>${l}</span>${balk(x.totaal,'var(--knop)')}<b>${x.totaal}%</b></div>`:'';
  return `<div class="wrap smal"><div class="top"><h1>Voor- en nameting</h1></div>
   <div class="kaart"><p style="margin-top:0">Met een voormeting en later een nameting zie je hoeveel je vooruit bent gegaan. Beide metingen hebben ${METING.n} opgaven van dezelfde soort (met andere getallen) en duren maximaal ${Math.round(METING.min*(extraTijd()?1.5:1))} minuten. Tijdens de meting krijg je geen uitleg.</p>
    ${rij(m.voor,'Voormeting')}${rij(m.na,'Nameting')}
    ${m.voor&&m.na?`<p><b>${m.na.totaal-m.voor.totaal>=0?'+':''}${m.na.totaal-m.voor.totaal} procentpunt</b> ${m.na.totaal>m.voor.totaal?'vooruit. Goed gedaan!':m.na.totaal===m.voor.totaal?'gelijk gebleven.':'achteruit. Bespreek dit met je docent.'}</p>`:''}
    <div class="voet" style="justify-content:flex-start">
     ${S.pilot?(m.na?'':`<p class="zacht klein" style="margin:0 12px 0 0">De eindmeting komt vanzelf als je leerkracht hem openzet.</p>`):!m.voor?`<button class="knop" onclick="startMeting('Voormeting')">Start voormeting (niveau ${S.niv})</button>`:
       `<button class="knop ${dagen<METING.minDagen?'zacht':''}" onclick="${dagen<METING.minDagen?`if(confirm('De voormeting is pas ${dagen} dagen geleden. Een nameting zegt meer na minstens ${METING.minDagen} dagen. Toch starten?'))`:''}startMeting('Nameting')">Start nameting (niveau ${m.voor.niv})</button>`}
     <button class="knop zacht" onclick="go('oefentoets')">Terug</button></div>
    ${m.voor?`<p class="zacht klein">Voormeting gemaakt op ${datumKort(m.voor.tijd)} (${dagen} dagen geleden).</p>`:''}</div></div>`;
};
// link vanaf het oefentoetsscherm
const _oefentoetsScherm=SCHERMEN.oefentoets;
SCHERMEN.oefentoets=function(){ return _oefentoetsScherm().replace(/<\/div>$/,`<div class="kaart" style="margin-top:14px"><span class="eyebrow" style="color:var(--knop)">Effectmeting</span><h2 style="margin:6px 0">Voor- en nameting</h2><p>Meet waar je nu staat, en kijk na een paar weken oefenen hoeveel je vooruit bent gegaan.</p><div class="voet" style="justify-content:flex-start"><button class="knop zacht" onclick="go('meting')">Naar de voor- en nameting</button></div></div></div>`) };

// ----- docent: rapportage -----
async function docEffect(){
  if(DOC.data&&DOC.data.lokaal){ melding('De rapportage werkt alleen met de server.'); return }
  try{ DOC.effect=await api('effect',{docentcode:DOC.code,klas:DOC.klas}); go('docentEffect') }catch(e){ melding(/Onbekende actie/i.test(e.message)?'Implementeer eerst de nieuwe versie van Code.gs.':esc(e.message)) }
}
SCHERMEN.docentEffect=function(){
  const e=DOC.effect||{leerlingen:[]}, s=e.stat; const f=x=>x==null?"–":nl(Math.round(x*10)/10);
  const oordeel=d=>d==null?'':d>=.8?'groot effect':d>=.5?'middelgroot effect':d>=.2?'klein effect':'geen aantoonbaar effect';
  return `<div class="wrap"><div class="top"><h1>Effectmeting${DOC.klas?' · '+esc(DOC.klas):''}</h1><button class="knop zacht klein" onclick="go('docent')">← Terug</button><button class="knop zacht klein" onclick="exportEffect()">CSV</button></div>
   <div class="kaart">${s?`<div class="statstrook"><div><span>Leerlingen met voor- én nameting</span><b>${s.n}</b></div><div><span>Gemiddeld bij voormeting</span><b>${f(s.voor)}%</b></div><div><span>Gemiddelde winst</span><b>${s.winst>=0?'+':''}${f(s.winst)} pp</b></div><div><span>Effectgrootte (d)</span><b>${s.d==null?'–':nl(Math.round(s.d*100)/100)}</b></div></div>
    <p>${s.beter} van de ${s.n} leerlingen gingen vooruit. ${s.d!=null?`Effectgrootte d = ${nl(Math.round(s.d*100)/100)}: <b>${oordeel(s.d)}</b> (gemiddelde winst gedeeld door de spreiding van de voormeting; vanaf 0,2 klein, 0,5 middelgroot, 0,8 groot). Ter vergelijking: een jaar gewoon rekenonderwijs levert vaak al een effect van rond de 0,4 op, dus een groei is pas bijzonder als hij daar duidelijk boven ligt.`:''}</p>
    <p class="zacht klein">Let op: zonder vergelijkingsgroep laat dit de groei zien, niet alleen het effect van de app. Ook het opnieuw maken van dezelfde soort opgaven geeft al wat winst. Voor een pilot: laat een andere klas dezelfde metingen maken zonder de app, of vergelijk met de groei van vorig jaar.</p>`:'<p class="zacht">Nog geen leerlingen met zowel een voor- als een nameting.</p>'}</div>
   <div class="kaart tabelwrap" style="margin-top:14px"><table><thead><tr><th>Naam</th><th>Klas</th><th>Niveau</th><th>Voormeting</th><th>Nameting</th><th>Verschil</th></tr></thead><tbody>${e.leerlingen.map(l=>`<tr><td>${esc(l.naam)}</td><td>${esc(l.klas)}</td><td>${l.voor?l.voor.niveau:'–'}</td><td>${l.voor?l.voor.totaal+'% <span class="zacht klein">'+datumKort(l.voor.tijd)+'</span>':'–'}</td><td>${l.na?l.na.totaal+'% <span class="zacht klein">'+datumKort(l.na.tijd)+'</span>':'–'}</td><td>${l.voor&&l.na?`<b>${l.na.totaal-l.voor.totaal>=0?'+':''}${l.na.totaal-l.voor.totaal}</b>`:'–'}</td></tr>`).join('')||'<tr><td colspan="6" class="zacht">Nog geen metingen.</td></tr>'}</tbody></table></div></div>`;
};
function exportEffect(){
  const e=DOC.effect||{leerlingen:[]}; const r=[['Naam','Klas','Niveau','Voormeting %','Datum voor','Nameting %','Datum na','Verschil']].concat(e.leerlingen.map(l=>[l.naam,l.klas,l.voor?l.voor.niveau:'',l.voor?l.voor.totaal:'',l.voor?new Date(l.voor.tijd).toLocaleDateString('nl-NL'):'',l.na?l.na.totaal:'',l.na?new Date(l.na.tijd).toLocaleDateString('nl-NL'):'',l.voor&&l.na?l.na.totaal-l.voor.totaal:'']));
  const csv=r.map(x=>x.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(';')).join('\n'); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'})); a.download='effectmeting.csv'; a.click();
}
// ===== Schoolpilot: meting voor en na, anoniem per groep (kwaliteitsdashboard, onderdeel Effect) =====
// Na de instaptoets maakt elke pilotleerling één keer de startmeting (= voormeting), aan het begin van de VOLGENDE sessie:
// zo blijft elke sessie kort (instaptoets en startmeting samen zijn voor groep 3 en 4 te lang) en is er nog niet geoefend. De eindmeting (= nameting, dezelfde
// soorten opgaven met andere getallen) gaat open als de leerkracht hem voor de groep openzet, of vanzelf in de laatste
// 14 dagen van de pilot. Alleen getallen gaan naar de school; geen namen.
const PILOT_EIND_DAGEN = 14, INSTAP_RUST_UUR = 3;
const instapNet = () => !!(S&&S.plaatsing&&S.plaatsing.tijd&&Date.now()-S.plaatsing.tijd<INSTAP_RUST_UUR*36e5);
function pilotMetingNodig(){
  if(!S||!S.pilot||!S.niv||S.metingBezig) return null;
  const m=metingStaat();
  if(!m.voor) return 'Voormeting';
  if(m.na) return null;
  const dagen=Math.floor((Date.now()-m.voor.tijd)/864e5);
  if(dagen<METING.minDagen) return null;
  const open=S.klasinst&&S.klasinst.nameting===true;
  const eind=S.pilotEind?Math.floor((new Date(S.pilotEind+'T23:59:59')-Date.now())/864e5):null;
  return (open||(eind!==null&&eind<=PILOT_EIND_DAGEN))?'Nameting':null;
}
function metingEerst(naam){ if(naam!=='home') return naam; const m=pilotMetingNodig(); if(!m) return naam; return (m==='Voormeting'&&instapNet())?'pilotMetingLater':'pilotMeting' }
SCHERMEN.pilotMetingLater=function(){
  return `<div class="wrap smal"><div class="top"><h1>Goed gedaan!</h1></div>
   <div class="kaart"><p style="margin-top:0">Je instaptoets is klaar. Nu weten we op welk niveau je begint.</p>
    <p>De volgende keer begin je met de <b>startmeting</b>. Dat is geen cijfer. Daarna ga je oefenen op je eigen niveau.</p>
    <p class="zacht klein">Je mag nu stoppen. Leg je kaartje weer op een veilige plek.</p></div></div>`;
};
SCHERMEN.pilotMeting=function(){
  const soort=pilotMetingNodig()||'Voormeting', start=soort==='Voormeting';
  return `<div class="wrap smal"><div class="top"><h1>${start?'Startmeting':'Eindmeting'}</h1></div>
   <div class="kaart"><p style="margin-top:0">${start
     ?'Voordat je gaat oefenen, maak je één keer de startmeting. Zo kunnen we later zien hoeveel je groeit.'
     :'Je hebt een tijd geoefend. Maak nu de eindmeting. Dan zie je hoeveel je vooruit bent gegaan.'}</p>
    <ul><li>${METING.n} opgaven, maximaal ${Math.round(METING.min*(extraTijd()?1.5:1))} minuten.</li><li>Je krijgt geen uitleg tussendoor. Doe gewoon je best.</li><li>Weet je iets niet? Dat is niet erg. Kies dan wat je denkt.</li></ul>
    <div class="voet" style="justify-content:flex-start"><button class="knop" onclick="startPilotMeting('${soort}')">Start de ${start?'startmeting':'eindmeting'}</button></div></div></div>`;
};
function startPilotMeting(soort){ startMeting(soort) }

// ===== Ontwikkelaarsmodus: alle niveaus open, elke opgave en elk vraagtype direct bekijken =====
// Ontgrendelen: Docent › inloggen met de docentcode (de server controleert die) › Ontwikkelaarsmodus,
// of met de master-ontwikkelaarscode (master.js): dan staat deze modus op dit apparaat meteen aan.
// Het ontwikkelaarsprofiel staat apart opgeslagen; het gewone leerlingaccount op dit apparaat blijft onaangeroerd.
// In deze modus gaat er niets naar de server: geen synchronisatie, geen foutenlog, niet in de vraagcontrole.
function devStaat(niv){ return Object.assign(nieuweStaat(),{naam:'Ontwikkelaar',klas:'klas 6 vwo',niv:niv||12,max:NIVEAUS.length,plaatsing:{niv:niv||12},ver:VER,dev:true}) }
function devAan(){
  if(!gsMaster()&&(!DOC.data||DOC.data.lokaal||!DOC.code)){ melding('Log eerst in met de docentcode.'); return }
  if(!devZetAan()){ melding('Opslaan lukt niet op dit apparaat.'); return }
  location.hash=''; location.reload();
}
function devZetAan(){ try{ localStorage.setItem(DEV_VLAG,'1'); if(!localStorage.getItem(DEV_VLAG+'-staat')) localStorage.setItem(DEV_VLAG+'-staat',JSON.stringify(devStaat(12))); return true }catch(e){ return false } }
// '0' = bewust uit; met de master-inlog gaat de modus dan niet vanzelf weer aan
function devUit(){ try{ localStorage.setItem(DEV_VLAG,'0') }catch(e){} location.hash=''; location.reload() }
function devVergrendel(){ if(!confirm('Master-inlog op dit apparaat uitzetten? Dat geldt voor al je apps op dit apparaat.')) return; gsMasterUit(); try{ localStorage.removeItem(DEV_VLAG) }catch(e){} location.hash=''; location.reload() }
// via de master-inlog aan, maar nog geen ontwikkelaarsprofiel: maak het aan
if(DEV){ try{ if(!localStorage.getItem(DEV_VLAG+'-staat')) devZetAan() }catch(e){} }
function devReset(){ if(!confirm('Voortgang van het ontwikkelaarsprofiel wissen?')) return; S=devStaat(S.niv||12); bewaar(false); melding('Voortgang gewist.'); go('dev') }
function devNiveau(n){ S.niv=n; S.max=NIVEAUS.length; bewaar(false); go('dev') }
function devKlas(k){ S.klas=k; bewaar(false); go('dev') }
const devVormen=ld=>[...new Set(vormen(ld).concat(ld.stappen?['faded1','faded2']:[]))];
function devItem(id,vorm){
  const ld=LD[id];
  SES={soort:'oefen',ctx:{modus:'ld',ld:id,niv:ld.niv},titel:'Ontwikkelaar · '+ld.naam,n:1,i:0,res:[],recent:[],start:{b:DOMEINEN.map(d=>domB(ld.niv,d.id))}};
  try{ toonItem(maakItem(id,{vorm,trede:vorm==='faded1'?1:vorm==='faded2'?2:3,bron:'oefen'})) }catch(e){ melding('Fout bij maken van '+id+'|'+vorm+': '+esc(e.message)) }
}
function devToets(){ startToets(S.niv) }
// de gekozen groep in het keuzemenu telt meteen, ook zonder eerst op Klas opslaan te tikken
function devInstap(){ const k=$('#devKlasSel'); if(k&&k.value&&k.value!==S.klas){ S.klas=k.value; bewaar(false) } go('instapIntro'); startInstap() }
SCHERMEN.dev=function(){
  if(!DEV) return SCHERMEN.home();
  const n=S.niv, N=NIVEAUS[n-1];
  const lds=d=>LDS.filter(l=>l.niv===n&&l.dom===d.id).sort((a,b)=>(b.begin?1:0)-(a.begin?1:0));
  return `<div class="wrap"><div class="top"><h1>🛠 Ontwikkelaar</h1><span class="chip">Niets gaat naar de server</span></div>
   <div class="kaart"><span class="eyebrow" style="color:var(--knop)">Niveau kiezen</span>
    <div class="devniv">${NIVEAUS.map((x,i)=>`<button class="${i+1===n?'aan':''}" onclick="devNiveau(${i+1})">${i+1}</button>`).join('')}</div>
    <p class="zacht" style="margin:8px 0 0">Niveau ${n}${N&&N.ref?' · '+esc(N.ref):''}${N&&N.titel?' · '+esc(N.titel):''}</p>
    <div class="voet" style="justify-content:flex-start;flex-wrap:wrap">
     <button class="knop" onclick="go('home')">Dashboard van niveau ${n}</button>
     <button class="knop zacht" onclick="devToets()">Rekentoets niveau ${n} starten</button>
     <button class="knop zacht" onclick="devInstap()">Instaptoets starten</button>
     <button class="knop zacht" onclick="startFit()">Rekenfit</button>
    </div>
    <label class="label">Groep of klas (bepaalt waar de instaptoets begint)</label>${klasSelect('devKlasSel',S.klas)}
    <div class="voet" style="justify-content:flex-start"><button class="knop zacht klein" onclick="devKlas($('#devKlasSel').value)">Klas opslaan</button><button class="knop zacht klein" onclick="devReset()">Voortgang wissen</button><button class="knop zacht klein" onclick="devUit()">Ontwikkelaarsmodus verlaten</button>${gsMaster()?'<button class="knop zacht klein" onclick="devVergrendel()">Master-inlog uitzetten op dit apparaat</button>':''}</div></div>
   ${DOMEINEN.map(d=>`<div class="kaart" style="--k:${d.k};margin-top:14px"><span class="eyebrow" style="color:${d.k}">${esc(d.naam)} · niveau ${n} · ${lds(d).length} leerdoelen</span>
    <table class="devtab">${lds(d).map(l=>`<tr><td><b>${esc(l.naam)}</b><br><small class="zacht">${esc(l.id)} · ${esc(subVan(l.dom,l.sub).naam)}${l.begin?' · <b>beginstof groep 3</b>':''}</small></td><td>${devVormen(l).map(v=>`<button class="knop zacht klein" onclick="devItem('${l.id}','${v}')">${esc(TREDE_LABEL[v]||v)}</button>`).join(' ')}</td></tr>`).join('')}</table></div>`).join('')}
  </div>`;
};
// zichtbaar label en waarschuwing bij het vangnet
if(DEV){
  document.body.classList.add('devmodus');
  const _profiel=profiel; profiel=function(){ _profiel(); const p=$('#profiel'); if(p&&!p.querySelector('.devlabel')) p.insertAdjacentHTML('afterbegin','<button class="devlabel" onclick="go(\'dev\')">🛠 Ontwikkelaar</button>') };
  const _over=opgaveOverslaan; opgaveOverslaan=function(){ try{ melding('Vangnet: '+Q.it.ld+'|'+Q.it.vorm+' rendert niet goed en is overgeslagen.') }catch(e){} return _over() };
}

// Rekenen op Niveau © 2026 Op Niveau. Contactformulier en demofilmpje.
// Contact: het bericht gaat naar de eigen server (Code.gs, actie 'contact', tabblad Contact). Geen server of een oude
// server: dan opent het mailprogramma met het bericht al ingevuld (CONTACT_MAIL).
// Demofilm: een uitlegfilmpje voor ouders (demo/uitleg-v4.mp4, zonder geluid, met tekst in beeld) in een venster boven de pagina.
const CONTACT_APP = 'rekenen';
const CONTACT_MAIL = 'info@op-niveau.nl';
const DEMOFILM = { src:'demo/uitleg-v4.mp4', poster:'demo/poster-v5.jpg', duur:'3 minuten' };
let contactStart = 0;

SCHERMEN.contact = function(){
  contactStart = Date.now();
  const rol = (S&&S.naam)?'leerling':'';
  const opt = (w,t)=>`<option value="${w}" ${w===rol?'selected':''}>${t}</option>`;
  return `<section class="foto held klein"><div class="in"><div><span class="eyebrow">Contact</span><h1>Stel je vraag</h1>
     <p>Een vraag over de app, een idee, of wilt u met uw school meedoen? Laat een bericht achter. U krijgt binnen een paar werkdagen antwoord per e-mail.</p></div></div></section>
   <div class="wrap" style="max-width:680px"><div class="kaart" id="contactKaart">
    <form id="contactForm" onsubmit="contactVerstuur(event)" novalidate>
     <label class="label" for="cRol">Ik ben</label>
     <select id="cRol">${opt('','Kies…')}${opt('ouder','Ouder of verzorger')}${opt('leerkracht','Leerkracht of docent')}${opt('schoolleiding','Schoolleiding of bestuur')}${opt('leerling','Leerling')}${opt('anders','Iets anders')}</select>
     <label class="label" for="cNaam">Naam</label><input type="text" id="cNaam" autocomplete="name" maxlength="60" value="${S&&S.naam?esc(S.naam):''}">
     <label class="label" for="cMail">E-mailadres <span class="zacht">(om u te antwoorden)</span></label><input type="email" id="cMail" autocomplete="email" maxlength="120" inputmode="email">
     <label class="label" for="cOnderwerp">Onderwerp</label><input type="text" id="cOnderwerp" maxlength="120">
     <label class="label" for="cBericht">Bericht</label><textarea id="cBericht" rows="6" maxlength="3000"></textarea>
     <div aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><label>Laat dit leeg <input type="text" id="cWebsite" tabindex="-1" autocomplete="off"></label></div>
     <p class="zacht klein" style="margin:12px 0 0">We gebruiken uw naam en e-mailadres alleen om dit bericht te beantwoorden. Na afhandeling worden ze binnen twaalf maanden gewist. Leerlingen: vraag het eerst aan je ouder of leerkracht.</p>
     <div class="voet"><button class="knop vol" id="cKnop" type="submit">Verstuur bericht</button></div>
    </form></div>
    <p class="mid zacht klein" style="margin-top:16px">Liever mailen? <a href="mailto:${CONTACT_MAIL}">${CONTACT_MAIL}</a></p>
    <p class="mid"><a href="#" onclick="go(S&&S.niv?'home':'welkom');return false">← Terug</a></p></div>${VOET()}`;
};

function contactMailto(v){
  const tekst = `${v.bericht}\n\n${v.naam}${v.rol?' ('+v.rol+')':''}`;
  return `mailto:${CONTACT_MAIL}?subject=${encodeURIComponent(v.onderwerp||'Vraag over '+(CONTACT_APP==='taal'?'Taal':'Rekenen')+' op Niveau')}&body=${encodeURIComponent(tekst)}`;
}
async function contactVerstuur(e){
  if(e) e.preventDefault();
  const v = { rol:$('#cRol').value, naam:$('#cNaam').value.trim(), email:$('#cMail').value.trim(), onderwerp:$('#cOnderwerp').value.trim(), bericht:$('#cBericht').value.trim() };
  if(!v.rol){ melding('Kies wie u bent.'); return }
  if(v.naam.length<2){ melding('Vul uw naam in.'); return }
  if(!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(v.email)){ melding('Vul een geldig e-mailadres in, dan kunnen we u antwoorden.'); return }
  if(v.bericht.length<5){ melding('Vul uw bericht in.'); return }
  const knop=$('#cKnop'); knop.disabled=true; knop.textContent='Bezig met versturen…';
  try{
    if(!DATA_ENDPOINT_URL) throw new Error('geen server');
    await api('contact', Object.assign({app:CONTACT_APP, website:$('#cWebsite').value, ms:Date.now()-contactStart}, v), DATA_ENDPOINT_URL);
    $('#contactKaart').innerHTML=`<div class="mid"><div class="groot">✉️</div><h2 style="margin-top:0">Bedankt voor uw bericht</h2>
      <p>We hebben het goed ontvangen en antwoorden zo snel mogelijk op <b>${esc(v.email)}</b>.</p>
      <div class="voet" style="justify-content:center"><button class="knop" onclick="go(S&&S.niv?'home':'welkom')">Terug naar de app</button></div></div>`;
  }catch(err){
    knop.disabled=false; knop.textContent='Verstuur bericht';
    if(/te veel/i.test(err.message||'')){ melding(esc(err.message),6000); return }
    if(/naam|e-mail|bericht/i.test(err.message||'')&&!/server|verbinding/i.test(err.message)){ melding(esc(err.message)); return }
    // geen verbinding of de server kent het contactformulier nog niet: via het mailprogramma
    $('#contactKaart').insertAdjacentHTML('beforeend',`<div class="fb hint" style="margin-top:16px"><b>Versturen lukte nu niet.</b><p>Stuur uw bericht dan per e-mail. Uw tekst staat er al in: <a href="${esc(contactMailto(v))}">open uw mailprogramma</a>, of mail naar ${CONTACT_MAIL}.</p></div>`);
  }
}

// ---------- demofilmpje ----------
function demoFilm(){
  if(document.getElementById('filmVenster')) return;
  const d=document.createElement('div'); d.id='filmVenster'; d.className='filmvenster'; d.setAttribute('role','dialog'); d.setAttribute('aria-modal','true'); d.setAttribute('aria-label','Uitlegfilmpje: zo werkt het');
  d.innerHTML=`<div class="filmkader"><button class="filmsluit" onclick="demoFilmSluit()" aria-label="Sluiten">✕</button>
    <video id="demoVideo" controls playsinline preload="metadata" poster="${DEMOFILM.poster}"><source src="${DEMOFILM.src}" type="video/mp4"></video>
    <p class="filmonder">Uitleg voor ouders in zeven stappen: instaptoets, oefenen op eigen niveau, hulp bij fouten, herhalen, de niveautoets, oefentoetsen en meekijken. Zonder geluid.</p></div>`;
  d.addEventListener('click',e=>{ if(e.target===d) demoFilmSluit() });
  document.body.appendChild(d); document.addEventListener('keydown',demoFilmToets);
  const v=$('#demoVideo'); try{ v.play().catch(()=>{}) }catch(e){} v.focus();
}
function demoFilmToets(e){ if(e.key==='Escape') demoFilmSluit() }
function demoFilmSluit(){ const d=document.getElementById('filmVenster'); if(!d) return; try{ $('#demoVideo').pause() }catch(e){} d.remove(); document.removeEventListener('keydown',demoFilmToets) }
const demoFilmKnop=(licht)=>`<button class="knop groot ${licht?'':'filmknop'}" onclick="demoFilm()" type="button">▶ Bekijk hoe het werkt <span style="opacity:.75;font-weight:600">(${DEMOFILM.duur})</span></button>`;

// ===== Voorpagina en inlogpagina =====
// rekenenopniveau.nl opent met een gewone voorpagina: wat is het, voor wie, hoe ziet het eruit.
// Rechtsboven staat de knop Inloggen. Die opent de inlogpagina (#inloggen) met alle manieren om in te loggen.
// Leerlingen die al ingelogd zijn gaan meteen naar hun dashboard; een schoollink (/dekerkuil) opent meteen het inlogscherm van de school.
// Vaste opbouw van elke vakpagina (zelfde in Rekenen, Taal en Topo; keuze Sander 2-12, "format A"):
// kop zoals op-niveau.nl · hero · filmpje · wat oefent uw kind · zo werkt het (4 vaste kaarten) · zo ziet het eruit (6)
// · voor wie en welke niveaus · aan de slag (alles via op-niveau.nl) · ook Op Niveau (de andere vakken) · voettekst.
// Alleen het VP-blok hieronder verschilt per vak. Aanmelden, prijzen, inloggen, scholen, contact en privacy staan op op-niveau.nl.
const VP = {
  app: 'Rekenen op Niveau', vak: 'rekenen',
  basis: 'https://op-niveau.nl/',
  doelgroep: 'groep 3 tot en met 6 vwo',
  kop: 'Rekenen oefenen op precies het goede niveau',
  intro: 'Rekenen op Niveau groeit met uw kind mee, van groep 3 tot en met 6 vwo. Een korte instaptoets laat zien waar uw kind staat. Daarna oefent het precies wat nog lastig is: uitdagend, maar nooit te moeilijk. Met uitleg bij elke fout en slim herhalen, zodat uw kind blijvend onthoudt wat het leert.',
  usp: ['Groeit mee', 'Leren van fouten', 'Blijvend onthouden', 'Klaar voor de rekentoets'],
  film: { src: 'demo/uitleg-v4.mp4', poster: 'demo/poster-v5.jpg', tekst: 'Zo werkt Rekenen op Niveau, in drie minuten (zonder geluid, met uitleg in beeld).' },
  onderdelen: [
    ['Getallen', 'Tellen, splitsen, optellen en aftrekken, tafels, delen en cijferen. Later negatieve getallen, machten en wortels.'],
    ['Verhoudingen', 'Breuken, procenten, kommagetallen en verhoudingstabellen, vaak in een situatie uit het dagelijks leven.'],
    ['Meten en meetkunde', 'Lengte, gewicht, inhoud, tijd en geld. Omtrek, oppervlakte, schaal en ruimtefiguren.'],
    ['Verbanden', 'Tabellen, grafieken en diagrammen lezen en maken, tot formules en verbanden in het voortgezet onderwijs.']
  ],
  werkt: [
    'Een korte instaptoets bepaalt waar uw kind begint. Gaat het goed, dan worden de opgaven moeilijker; gaat het mis, dan makkelijker. Een niveau is pas gehaald na een niveautoets.',
    'Bij een fout krijgt uw kind eerst een hint die past bij de denkfout, bijvoorbeeld bij breuken. Daarna volgt uitleg stap voor stap en meteen een vergelijkbare opgave.',
    'Wat uw kind beheerst, komt terug na 2 dagen, 1 week, 2 weken, 1 maand en 2 maanden. Fouten gaan naar de foutenbank en komen later opnieuw.',
    'Per onderdeel ziet uw kind hoe ver het is. Voor groep 7 en 8 zijn er oefentoetsen voor de doorstroomtoets, in het voortgezet onderwijs voor 1F, 2F en 3F.'
  ],
  schermen: [
    ['instaptoets', 'Korte instaptoets', 'De toets past zich aan: na een fout komt een makkelijkere opgave, na twee goede een moeilijkere.'],
    ['dashboard', 'Het eigen dashboard', 'Per onderdeel ziet uw kind hoe ver het is en wat nog aandacht nodig heeft.'],
    ['hint', 'Hulp bij een fout', 'Eerst een hint bij de denkfout, daarna uitleg stap voor stap.'],
    ['oefentoets', 'Oefentoetsen', 'Oefenen voor de doorstroomtoets in groep 8 en voor de rekentoets 1F, 2F en 3F.'],
    ['ouders', 'Meekijken als ouder', 'Hoeveel er is geoefend, wat goed gaat en wat nog moeite kost, met een tip voor thuis.'],
    ['niveaus', 'Twaalf niveaus', 'Van tellen in groep 3 tot het eindniveau van het vwo. Elk kind gaat in zijn eigen tempo omhoog.']
  ],
  niveaus: 'Twaalf niveaus, van de eerste sommen in groep 3 tot het eindniveau van 6 vwo. Uw kind begint op het niveau dat past, niet op het niveau van de klas.'
};
// De vier vakken, in dezelfde volgorde en met dezelfde tekst als op op-niveau.nl
const VP_VAKKEN = [
  ['rekenen', 'Rekenen op Niveau', 'Groep 3 tot en met 6 vwo', 'Getallen, verhoudingen, meten en meetkunde, verbanden.', 'https://rekenenopniveau.nl/'],
  ['taal', 'Taal op Niveau', 'Groep 3 tot en met 6 vwo', 'Lezen, woordenschat, spelling en grammatica, met voorleesknop.', 'https://taal-op-niveau.nl/'],
  ['topo', 'Topo op Niveau', 'Groep 4 tot en met de brugklas', 'Nederland, Europa en de wereld op een echte kaart.', 'https://topoopniveau.nl/'],
  ['typen', 'Typen op Niveau', 'Groep 5 tot volwassen', 'Blind typen met tien vingers, tot het typdiploma.', 'https://typenopniveau.nl/']
];
// Vier vaste kaarten "Zo werkt het" (koppen en iconen zijn in elk vak gelijk)
const VP_WERKT = [
  ['Groeit met uw kind mee', '<path d="M4 18h4v-4h4v-4h4V6h4"/><path d="M16 6h4v4"/>'],
  ['Leren van fouten', '<path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/><path d="M9.5 19h5M10.5 21.5h3"/>'],
  ['Blijvend onthouden', '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>'],
  ['Zelf zien dat je groeit', '<path d="M4 20h16"/><path d="M7 16v-3M12 16V9M17 16V5"/>']
];
const vpIcoon = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const vpSchool = () => typeof SCHOOL !== 'undefined' && !!SCHOOL;
// de terugknop van de browser regelt terug.js
const vpNaarInloggen = () => go('inloggen');
const vpNaarVoorpagina = () => go('welkom');
// menu bovenaan (zoals op op-niveau.nl): springt naar een blok op de voorpagina
function vpNaar(id) {
  if (scherm !== 'welkom') go('welkom');
  const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Slimme Start: een kwartier oefenen dat de app zelf kiest, op het startscherm van Op Niveau (op-niveau.nl/app en de app)
function vpSlim() {
  const vak = VP.app.replace(' op Niveau', ''), typen = VP.vak === 'typen';
  return `<div class="kaart vpslim"><div class="vpslimkop"><span class="vpslimic" aria-hidden="true"><svg viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="22" r="14" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M20 22V14M20 22l6 4M15 4h10" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg></span>
     <div><span class="eyebrow vpslimey">Nieuw</span><h3>Slimme Start: de app kiest wat uw kind oefent</h3></div></div>
     <p>Met Slimme Start kiest de app zelf wat uw kind het beste kan oefenen. Uw kind oefent ${typen ? 'met de toetsen die nog lastig zijn' : 'met vragen die het bijna kan, en met vragen die het eerder fout had'}. Een klokje laat zien hoeveel minuten er nog over zijn.</p>
     <ul><li><b>Slimme Start bij ${esc(vak)}:</b> 15 minuten oefenen in dit vak.</li>
      <li><b>Slimme Start voor alle vakken:</b> 20 minuten. Eerst 10 minuten herhalen in het vak waar het meeste klaarstaat om te herhalen, daarna 10 minuten nieuwe stof in een ander vak.</li>
      <li><b>Niveau en voortgang:</b> op het startscherm ziet uw kind per vak het niveau (van 1 tot 12), hoeveel procent het al op weg is naar het volgende niveau, en per onderdeel een cirkel die zich vult.</li></ul>
     <p class="klein zacht">U vindt Slimme Start op het startscherm van Op Niveau: <a href="https://op-niveau.nl/app/">op-niveau.nl/app</a>.</p></div>`;
}

SCHERMEN.welkom = function () {
  if (vpSchool() && !(S && S.naam)) return SCHERMEN.pilotWelkom();
  // ouders kennen 1F, 1S, 2F en 3F vaak niet: per niveau ook ongeveer welke groep of klas (zie de kop van src/niveaus/n*.js)
  const ONGEVEER = { 5: 'groep 7', 6: 'groep 8', 7: 'klas 1', 8: 'klas 2', 9: 'klas 3', 10: 'klas 4', 11: 'klas 5', 12: 'havo/vwo' };
  const ladder = NIVEAUS.map(x => `<li><b>${x.n}</b><span>${esc(ONGEVEER[x.n] ? ONGEVEER[x.n].replace(/^./, c => c.toUpperCase()) : x.ref)}</span>${ONGEVEER[x.n] ? `<span class="vpref">${esc(x.ref)}</span>` : ''}</li>`).join('');
  const B = VP.basis;
  return `<section class="foto held vpheld" style="${foto('start', 1800)}"><div class="in"><div>
    <span class="eyebrow">${esc(VP.app)} · ${esc(VP.doelgroep)}</span>
    <h1>${esc(VP.kop)}</h1>
    <p>${esc(VP.intro)}</p>
    <div class="heldknoppen"><a class="knop groot vpactie" href="${B}account.html?aanmelden=1">Probeer 7 dagen gratis</a><a class="knop groot demoknop" href="https://op-niveau.nl/demo/?vak=${VP.vak}">Probeer een paar vragen</a>${VP.film ? `<button class="knop groot filmknop paarsknop" type="button" onclick="vpNaar('filmpje')">▶ Bekijk het filmpje</button>` : ''}</div>
    <ul class="usp">${VP.usp.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div></div></section>
   <main class="vp">
   ${VP.film ? `<section class="vpblok" id="filmpje"><div class="vpin vpfilmblok">
    <span class="eyebrow vpey">Het filmpje</span>
    <h2>Zo werkt ${esc(VP.app)}</h2>
    <figure class="kaart vpvideo"><video controls playsinline preload="metadata" poster="${VP.film.poster}"><source src="${VP.film.src}" type="video/mp4"></video><figcaption>${esc(VP.film.tekst)}</figcaption></figure>
   </div></section>` : ''}
   <section class="vpblok vpgrijs"><div class="vpin">
    <span class="eyebrow vpey">Wat oefent uw kind?</span>
    <h2>${VP.onderdelen.length === 3 ? 'Drie' : 'Vier'} onderdelen</h2>
    <div class="vponderdelen">${VP.onderdelen.map(([t, x]) => `<div class="kaart vponderdeel"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('')}</div>
   </div></section>
   <section class="vpblok" id="zo-werkt-het"><div class="vpin">
    <span class="eyebrow vpey">Zo werkt het</span>
    <h2>Elke app werkt op dezelfde slimme manier</h2>
    <div class="vpkenmerken">${VP_WERKT.map(([t, ic], i) => `<div class="kaart vpkenmerk"><span class="vpicoon">${vpIcoon(ic)}</span><h3>${esc(t)}</h3><p>${esc(VP.werkt[i])}</p></div>`).join('')}</div>
    ${vpSlim()}
   </div></section>
   <section class="vpblok vpgrijs" id="zo-ziet-het-eruit"><div class="vpin">
    <span class="eyebrow vpey">Zo ziet het eruit</span>
    <h2>Een kijkje in de app</h2>
    <div class="vpschermen">${VP.schermen.map(([f, t, x], i) => `<figure class="kaart"><img src="voorpagina/${f}.jpg" alt="${esc(t)}" loading="lazy" width="960" height="640"><figcaption><b>${i + 1}. ${esc(t)}</b>${esc(x)}</figcaption></figure>`).join('')}</div>
   </div></section>
   <section class="vpblok"><div class="vpin">
    <span class="eyebrow vpey">Voor wie en welke niveaus?</span>
    <h2>Van ${esc(VP.doelgroep)}</h2>
    <p class="vplead">${esc(VP.niveaus)}</p>
    <ol class="vpladder" aria-label="De twaalf niveaus">${ladder}</ol>
    ${NIVEAUS.some(x => /F$/.test(x.ref)) ? '<p class="klein zacht" style="margin-top:10px">De groep of klas is een richtlijn: uw kind begint op het eigen niveau. 1F, 2F en 3F zijn de landelijke rekenniveaus. 1F hoort bij het eind van de basisschool, 1S is het streefniveau voor groep 8, 2F hoort bij het vmbo en de onderbouw, 3F bij havo en vwo.</p>' : ''}
   </div></section>
   <section class="vpblok vpgrijs" id="aan-de-slag"><div class="vpin">
    <div class="kaart vpstartblok"><div><span class="eyebrow vpey">Aan de slag</span><h2>Probeer 7 dagen gratis</h2>
     <p>U regelt alles op op-niveau.nl: een ouderaccount maken, een of meer apps kiezen en uw kind toevoegen. De eerste 7 dagen zijn gratis. Alle prijzen vindt u op op-niveau.nl. Uw kind heeft geen e-mailadres of wachtwoord nodig: na het inloggen koppelt u het apparaat met een QR-code of link.</p></div>
     <div class="vprij"><a class="knop vpactie" href="${B}account.html?aanmelden=1">Aanmelden</a><a class="knop zacht" href="${B}prijzen.html">Prijzen</a><a class="knop zacht" href="${B}account.html">Inloggen</a></div>${typeof winkelKnoppen === 'function' && winkelKnoppen() ? `<p class="klein" style="margin:14px 0 6px">Of download de gratis app Op Niveau:</p>${winkelKnoppen()}` : ''}</div>
   </div></section>
   <section class="vpblok"><div class="vpin">
    <span class="eyebrow vpey">Ook Op Niveau</span>
    <h2>Combineer met een andere app</h2>
    <div class="vpzussen">${VP_VAKKEN.filter(v => v[0] !== VP.vak).map(([k, n, g, x, u]) => `<a class="kaart vpzuskaart" data-vak="${k}" href="${u}"><span class="eyebrow">${esc(g)}</span><h3>${esc(n)}</h3><p>${esc(x)}</p><b>Meer over ${esc(n.replace(' op Niveau', ''))} →</b></a>`).join('')}</div>
    <div class="kaart vpstart"><div><h3>Al een account?</h3><p class="zacht">Log in op op-niveau.nl. Daar koppelt u ook de iPad of laptop van uw kind, met een QR-code of link.</p></div><a class="knop" href="${VP.basis}account.html">Inloggen</a></div>
    ${installLink()}
   </div></section></main>${VOET()}`;
};

// Inlogpagina: alle manieren om binnen te komen op één plek.
SCHERMEN.inloggen = function () {
  if (vpSchool() && !(S && S.naam)) return SCHERMEN.pilotWelkom();
  if (location.hash === '#school') window.VP_SCHOOLINLOG = true;
  if (!window.VP_SCHOOLINLOG && typeof GEZIN !== 'undefined' && GEZIN.url) return `<div class="wrap vpinlog" style="max-width:640px">
   <p class="vpterug"><a href="#" onclick="vpNaarVoorpagina();return false">← Terug naar de voorpagina</a></p>
   <h1>Inloggen</h1>
   <div class="kaart"><h3 style="margin-top:0">Met een ouderaccount</h3>
    <p>Uw ouderaccount regelt u op op-niveau.nl. Daar koppelt u ook dit apparaat: scan de QR-code of open de koppellink op dit apparaat. Dan gaat ${esc(typeof INST_APP !== 'undefined' ? INST_APP : 'de app')} vanzelf open.</p>
    <div class="vprij"><a class="knop" href="${VP.basis}account.html">Inloggen op op-niveau.nl</a><a class="knop zacht" href="${VP.basis}account.html?aanmelden=1">Aanmelden</a></div>
    <p class="klein zacht" style="margin-bottom:0">Heb je een koppelcode gekregen? <a href="#" onclick="go('gezinKoppel');return false">Typ hem hier in</a>.</p></div>
   ${installLink()}</div>${VOET()}`;
  const tegel = (ey, t, x, knop, actie) => `<div class="kaart vptegel"><span class="eyebrow vpey">${ey}</span><h3>${t}</h3><p class="zacht">${x}</p><button class="knop vol" onclick="${actie}">${knop}</button></div>`;
  const tegels = [
    typeof PILOTS !== 'undefined' ? tegel('School', 'Ik heb een kaartje van school', 'Log in met de code op je kaartje.', 'Inloggen met kaartje', "go('pilotWelkom')") : '',
    typeof GEZIN !== 'undefined' && GEZIN.url ? tegel('Thuis', 'Thuis met een ouderaccount', 'Je ouder stuurt je een koppellink van op-niveau.nl. Open die op dit apparaat, of typ hier de code.', 'Koppel dit apparaat', "go('gezinKoppel')") : '',
    typeof demoStart === 'function' ? tegel('Demo', 'Eerst rondkijken', 'Probeer de app zonder account. Er wordt niets bewaard.', 'Bekijk de demo', 'demoStart()') : ''
  ].filter(Boolean);
  return `<div class="wrap vpinlog" style="max-width:1000px">
   <p class="vpterug"><a href="#" onclick="vpNaarVoorpagina();return false">← Terug naar de voorpagina</a></p>
   <h1>Inloggen</h1><p class="zacht vplead">Kies hoe je wilt inloggen.</p>
   ${tegels.length ? `<div class="vptegels">${tegels.join('')}</div>` : ''}
   <div class="welkom-grid" id="aanmelden" style="margin-top:22px">
   ${serverModus() ? `<div class="kaart"><span class="eyebrow" style="color:var(--knop)">Terugkomen</span><h3 style="margin:6px 0 0">Ik heb al een account</h3>
    <p class="zacht" style="margin:6px 0 0;font-size:15px">Nieuw apparaat, of de app opnieuw geopend? Vul je leerling-ID en herstelcode in. Je voortgang komt terug.</p>
    <label class="label" for="hId">Leerling-ID</label><input type="text" id="hId" autocapitalize="characters" placeholder="bijv. K1-K7QM">
    <label class="label" for="hCode">Herstelcode (6 cijfers)</label><input type="text" id="hCode" inputmode="numeric" maxlength="6" onkeydown="if(event.key==='Enter')herstelAccount()">
    <div class="voet"><button class="knop vol" onclick="herstelAccount()">Herstel mijn voortgang</button></div></div>` :
    `<div class="kaart"><h3 style="margin-top:0">Testmodus</h3><p class="zacht" style="margin:0">Er is nog geen server ingesteld. De voortgang staat alleen op dit apparaat.</p></div>`}
   <div class="kaart"><span class="eyebrow" style="color:var(--knop)">Eerste keer</span><h3 style="margin:6px 0 0">Ik ben nieuw</h3>
    <label class="label" for="wNaam">Je voor- en achternaam</label><input type="text" id="wNaam" autocomplete="name">
    <label class="label" for="wKlas">Je groep of klas</label>${klasSelect('wKlas')}
    ${serverModus() ? `<label class="label" for="wCode">Inschrijfcode</label><input type="text" id="wCode" autocomplete="off" autocapitalize="characters">
    <p class="zacht" style="margin:6px 0 0;font-size:14px">Een nieuw account maken kan alleen met een inschrijfcode. Die krijg je van je leerkracht. Thuis oefenen? Dan maakt je ouder een <a href="${VP.basis}">ouderaccount</a>.</p>` : ''}
    <div class="voet"><button class="knop zacht vol" id="wMaak" onclick="nieuwAccount()">Account maken</button></div></div></div>
   <p class="mid zacht" style="margin-top:22px">Ben je leerkracht? <a href="#" onclick="go('docentLogin');return false">Log hier in als docent</a>.</p>
   ${installLink()}</div>${VOET()}`;
};

// Kop en hero van de voorpagina als één vlak (zoals op op-niveau.nl): de hoogtes gaan naar CSS, zodat raster en kleurverloop doorlopen.
function vpNaad() {
  const k = document.querySelector('.topnav'), h = document.querySelector('.vpheld');
  if (!k || !h) { document.body.classList.remove('vpnaad'); return; }
  document.body.style.setProperty('--kopH', k.offsetHeight + 'px');
  document.body.style.setProperty('--heldH', h.offsetHeight + 'px');
  document.body.classList.add('vpnaad');
}
(function () {
  const app = document.getElementById('app');
  if (app && window.MutationObserver) new MutationObserver(vpNaad).observe(app, { childList: true });
  window.addEventListener('resize', vpNaad);
  const k = document.querySelector('.topnav');
  if (window.ResizeObserver) { const ro = new ResizeObserver(vpNaad); if (k) ro.observe(k); if (app) ro.observe(app); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(vpNaad);
})();

// ===== Terugknop van de browser en de telefoon =====
// Elk scherm krijgt een eigen plek in de geschiedenis van de browser. Zo werkt de gewone terugknop (laptop, telefoon,
// swipe) overal, en hoeft niemand op "← Terug" te drukken. Het adres blijft gewoon (alleen de inlogpagina heeft #inloggen).
let _terugBezig = false;
const TIJDELIJK = ['quiz', 'code'];                                     // hier ga je met "terug" niet opnieuw naartoe
const VOOR_INLOG = ['welkom', 'inloggen', 'pilotWelkom', 'gezinKoppel']; // na inloggen niet meer terug naar het inlogscherm
const schermUrl = naam => location.pathname + location.search + (naam === 'inloggen' ? '#inloggen' : '');
function geschiedenis(naam, p) {
  if (_terugBezig) return;
  const st = history.state, eigen = st && st.opniveau, url = schermUrl(naam);
  let data; try { data = JSON.parse(JSON.stringify(p || {})) } catch (e) { data = {} }
  const nieuw = { opniveau: 1, s: naam, p: data };
  try {
    if (!eigen || st.s === naam) history.replaceState(nieuw, '', url);   // eerste scherm, of hetzelfde scherm opnieuw getekend
    else history.pushState(nieuw, '', url);
  } catch (e) {}
}
window.addEventListener('popstate', e => {
  const st = e.state, ingelogd = !!(S && S.naam);
  if (!(st && st.opniveau) && location.hash && location.hash !== '#inloggen') return;   // de app zet zelf een #adres (bijv. #docent vlak voor herladen)
  // midden in een toets of instaptoets: eerst vragen; bij "nee" blijft de leerling waar hij was
  if (scherm === 'quiz' && typeof oefenActief !== 'undefined' && oefenActief && typeof SES !== 'undefined' && SES && (SES.soort === 'toets' || SES.soort === 'instap')) {
    if (!confirm(SES.soort === 'toets' ? 'Wil je stoppen met de toets? Je antwoorden tellen dan niet.' : 'Wil je stoppen met de instaptoets? Je kunt hem later opnieuw starten.')) {
      try { history.pushState({ opniveau: 1, s: 'quiz', p: {} }, '', schermUrl('quiz')) } catch (x) {}
      return;
    }
  }
  if (scherm === 'quiz') { try { bewaar() } catch (x) {} }
  let doel = st && st.opniveau ? st.s : (location.hash === '#inloggen' ? 'inloggen' : (ingelogd ? 'home' : 'welkom'));
  if (TIJDELIJK.includes(doel)) { history.back(); return }                 // een afgelopen oefenronde sla je over
  if (ingelogd && VOOR_INLOG.includes(doel)) doel = 'home';
  if (!ingelogd && !VOOR_INLOG.concat(['contact', 'installeren', 'docentLogin', 'pilotInfo', 'docent', 'docentLeerling', 'docentAnalyse', 'docentEffect', 'docentStem', 'werkbladen', 'codekaarten', 'iepInvoer', 'dev']).includes(doel)) doel = 'welkom';
  if (doel === 'home' && ingelogd && typeof KLASSEN !== 'undefined' && !S.niv) doel = 'instapIntro';
  _terugBezig = true;
  try { go(doel, (st && st.opniveau && st.s === doel && st.p) || {}) } finally { _terugBezig = false }
  try { const nu = history.state; if (!nu || !nu.opniveau || nu.s !== scherm) history.replaceState({ opniveau: 1, s: scherm, p: param || {} }, '', schermUrl(scherm)) } catch (x) {}
});

// ===== Startscherm "Alle vakken" (de schil van Op Niveau) =====
// Eerste stap naar één Op Niveau-app: na het inloggen ziet de leerling een korte opening en daarna alle vakken,
// elk met een cirkel per onderdeel. Welke vakken open staan, bepaalt de school (SCHIL_SCHOLEN). In de pilot van
// De Kerkuil staat alleen Rekenen open; de andere vakken zijn zichtbaar met een slotje en een korte uitleg.
// Op de gewone site (zonder school) verandert er niets: daar blijft het Rekenen-dashboard het beginscherm.
const SCHIL_SCHOLEN = { KU: { open: ['rekenen'] }, VB: { open: ['rekenen'] } };
// Een vak openzetten voor een school (bijvoorbeeld Topo in de weken voor de topotoets): naam toevoegen aan 'open'.
const SCHIL_VAKKEN = [
  { id: 'rekenen', naam: 'Rekenen', k: '#C8651A', ic: '🔢',
    delen: () => DOMEINEN.map(d => ({ naam: d.kort, k: d.k, b: (S && S.niv) ? domB(S.niv, d.id) : 0 })) },
  { id: 'taal', naam: 'Taal', k: '#127F76', ic: '📖',
    delen: () => [['Lezen', '#f08a09'], ['Woorden', '#1b8fb0'], ['Spelling', '#3f8f3a'], ['Zinnen', '#7a5bd6']].map(([naam, k]) => ({ naam, k, b: 0 })) },
  { id: 'topo', naam: 'Topo', k: '#9A6B00', ic: '🗺️',
    delen: () => [['Nederland', '#9A6B00'], ['Europa', '#1F6FA8'], ['Wereld', '#2E7D4F']].map(([naam, k]) => ({ naam, k, b: 0 })) },
  { id: 'typen', naam: 'Typen', k: '#B23A6E', ic: '⌨️',
    delen: () => [['Toetsen', '#B23A6E'], ['Vlot typen', '#1F6FA8'], ['Voor school', '#2E7D4F']].map(([naam, k]) => ({ naam, k, b: 0 })) }
];
const schilSchool = () => SCHIL_SCHOLEN[actiefSchoolthema()] || null;
const schilActief = () => !!(schilSchool() && S && S.naam);
const schilOpen = id => { const s = schilSchool(); return !!(s && s.open.includes(id)) };
// Eén keer per bezoek: het eerste scherm na het inloggen of openen wordt de schil (met opening).
const SCHIL_SESSIE = 'opn-schil-gezien';
function schilEerst(naam){
  if (naam !== 'home' && naam !== 'instapIntro') return naam;
  if (!schilActief()) return naam;
  try { if (sessionStorage.getItem(SCHIL_SESSIE)) return naam; sessionStorage.setItem(SCHIL_SESSIE, '1') } catch (e) { return naam }
  return 'schil';
}
// kleine cirkel per onderdeel; dicht = grijze ring zonder getal. Open cirkels vullen in de vier Op Niveau-kleuren
// (oranje, turkoois, paars, geel), in die volgorde per onderdeel, in elk vak hetzelfde.
const SCHIL_KLEUREN = ['#F28C28', '#22B8A7', '#7B55D6', '#F7C948'];
function schilRing(d, dicht, i){
  const k = SCHIL_KLEUREN[(i || 0) % SCHIL_KLEUREN.length];
  const W = 64, c = W / 2, r = c - 7, sw = 8, b = dicht ? 0 : Math.max(0, Math.min(100, d.b || 0));
  const lab = dicht ? `${d.naam}: nog niet open` : `${d.naam}: ${b}%`;
  return `<figure class="schilring"><svg viewBox="0 0 ${W} ${W}" role="img" aria-label="${esc(lab)}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${dicht ? 'var(--ring)' : k}" stroke-opacity="${dicht ? 1 : .2}" stroke-width="${sw}"/>` +
    (b > 0 ? `<path d="${boog(c, c, r, 0, Math.min(359.9, 3.6 * b))}" fill="none" stroke="${k}" stroke-width="${sw}" stroke-linecap="round"/>` : '') +
    `<text x="${c}" y="${c + 5}" text-anchor="middle" class="schilgetal">${dicht ? '' : b + '%'}</text></svg><figcaption>${esc(d.naam)}</figcaption></figure>`;
}
function schilKaart(v){
  const open = schilOpen(v.id), delen = v.delen();
  const actie = open ? `schilNaar('${v.id}')` : `schilDicht('${v.id}')`;
  const sub = open ? (v.id === 'rekenen' && S && S.niv ? `Niveau ${S.niv}` : 'Begin hier') : '<svg class="schilslot" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="2.5" y="7" width="11" height="8" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg> Nog niet open';
  return `<button class="schilvak ${open ? 'open' : 'dicht'}" style="--vk:${v.k}" onclick="${actie}" aria-label="${esc(v.naam)}${open ? '' : ', nog niet open'}">
    <span class="schilkop"><img class="schilic" src="huisstijl/logo/vak/${v.id}.svg" alt="" width="48" height="48"><span><b>${esc(v.naam)}</b><small>${sub}</small></span>${open ? '<span class="schilpijl" aria-hidden="true">→</span>' : ''}</span>
    <span class="schilringen">${delen.map((d, i) => schilRing(d, !open, i)).join('')}</span></button>`;
}
function schilNaar(id){
  if (id !== 'rekenen') return;
  if (!KLASSEN.includes(S.klas)) return go('klasKiezen');
  go(S.niv ? 'home' : 'instapIntro');
}
function schilDicht(id){
  const v = SCHIL_VAKKEN.find(x => x.id === id); const t = schoolthema();
  const oud = document.getElementById('schildlg'); if (oud) oud.remove();
  const d = document.createElement('div'); d.id = 'schildlg'; d.className = 'schildlg'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'schildlgkop');
  d.innerHTML = `<div class="schildlgin"><img class="schilic groot" src="huisstijl/logo/vak/${v ? v.id : 'rekenen'}.svg" alt="" width="72" height="72">
    <h2 id="schildlgkop">${esc(v ? v.naam : 'Dit vak')} staat nog niet open</h2>
    <p>${t && t.voorbeeld ? 'In dit voorbeeld oefen je met <b>Rekenen</b>. Welke vakken openstaan, kiest de school.' : `In de pilot van ${esc(t ? t.kort : 'jouw school')} oefen je met <b>Rekenen</b>. De andere vakken staan nog dicht.`}</p>
    <p class="zacht">Voor ouders: wilt u thuis ook ${esc(v ? v.naam : 'dit vak')} en de andere vakken gebruiken? Dat kan met de volledige app van Op Niveau, via <b>op-niveau.nl</b>.</p>
    <div class="voet" style="justify-content:center"><button class="knop" onclick="schilSluit()">Terug naar mijn vakken</button></div></div>`;
  d.addEventListener('click', e => { if (e.target === d) schilSluit() });
  document.body.appendChild(d); const k = d.querySelector('button'); if (k) k.focus();
}
function schilSluit(){ const d = document.getElementById('schildlg'); if (d) d.remove() }
document.addEventListener('keydown', e => { if (e.key === 'Escape') schilSluit() });
// Opening: logo van Op Niveau (en van de school), kort in beeld. Tik = overslaan. Rustige modus of minder beweging: geen animatie.
function schilOpening(){
  if (document.getElementById('schilopening')) return;
  const rustig = document.body.classList.contains('rustig') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (rustig) return;
  const t = schoolthema(), o = document.createElement('div'); o.id = 'schilopening'; o.className = 'schilopening'; o.setAttribute('aria-hidden', 'true');
  o.innerHTML = `<div class="schilopin"><img src="huisstijl/logo/icoon.svg" alt="" width="120" height="120" class="schilopicoon">
    <div class="schilopnaam">Op <i>Niveau</i></div>${t ? `<div class="schilopschool"><img src="${t.logo}" alt="" width="63" height="60"><span>${esc(t.kort)}</span></div>` : ''}</div>`;
  const weg = () => { o.classList.add('weg'); setTimeout(() => o.remove(), 450) };
  o.addEventListener('click', weg); document.body.appendChild(o); setTimeout(weg, 1700);
}
SCHERMEN.schil = () => {
  setTimeout(schilOpening, 0);
  const t = schoolthema();
  return `<div class="wrap schil"><div class="schilwelkom">${schoolLogo('schillogo')}<div>
      <span class="eyebrow">${esc(t ? t.naam : 'Op Niveau')}</span><h1>Hallo ${esc(S.naam || '')}!</h1><p class="zacht">Kies een vak. De cirkels laten zien hoe ver je bent.</p></div></div>
    <div class="schilraster">${SCHIL_VAKKEN.map(schilKaart).join('')}</div>
    <p class="zacht schilvoet">Op Niveau · oefenen op jouw eigen niveau</p></div>`;
};

// ===== Op Niveau-app: dit vak op het startscherm · © 2026 Op Niveau =====
// Voortgang die mee teruggaat naar het startscherm (alleen getallen) en hoe Slimme Start begint. Zie opnapp.js.
// n = niveau (1 t/m 12), p = hoe ver op weg in dat niveau (gemiddelde van de domeinen), d = procent per domein.
const OPN_VAK = {
  id: 'rekenen', naam: 'Rekenen',
  voortgang() {
    if (typeof S === 'undefined' || !S || !S.niv) return null;
    const d = DOMEINEN.map(x => domB(S.niv, x.id));
    return { n: S.niv, p: d.reduce((a, b) => a + b, 0) / d.length, d, h: this.teHerhalen() };
  },
  // h = hoeveel er klaarstaat om te herhalen: herhalingen die op tijd terug moeten komen + fouten uit de foutenbank
  teHerhalen() { return onderhoudDue().length + fbDue().length; },
  slim() { if (S && S.niv) startOefen({ modus: 'slim' }); },
  // Slimme Start deel 1 (herhalen): eerst wat op tijd terug moet komen, dan de foutenbank; is er niets, dan gewoon slim oefenen
  herhaal() { if (!S || !S.niv) return; startOefen({ modus: onderhoudDue().length ? 'herhaal' : fbDue().length ? 'fouten' : 'slim' }); },
  // Gratis instaptoets in de app (zie opnapp.js): een anonieme toestand op dit apparaat ('Gast', demo: er gaat niets naar
  // de server), groep of klas kiezen, de instaptoets, daarna dicht. Uitslag: niveau en per domein het niveau van de plaatsing.
  test: {
    uitslagScherm: 'uitslag',
    heeftAccount() { return !!(S && !S.opnTest && (S.gezin || S.pilot || S.code || (S.id && S.naam))); },
    isTest() { return !!(S && S.opnTest); },
    start() { S = nieuweStaat(); Object.assign(S, { id: 'TEST-' + Math.random().toString(36).slice(2, 6).toUpperCase(), naam: 'Gast', demo: true, opnTest: true }); bewaar(false); go('klasKiezen'); },
    klaar() { return !!(S && S.opnTest && S.niv); },
    mag(scherm) { return ['klasKiezen', 'instapIntro', 'quiz', 'uitslag'].includes(scherm) || (scherm === 'home' && !S.niv && !!S.klas); },
    uitslag() { const pr = (S.plaatsing && S.plaatsing.profiel) || {}; return { n: S.niv, delen: DOMEINEN.map(d => [d.naam, pr[d.id] || S.niv]) }; }
  }
};

// Leerlingdossier: dezelfde getallen gaan bij het opslaan mee naar de server (alleen getallen, geen naam), zodat het
// startscherm, het ouderportaal en de leerkracht alle vakken samen kunnen laten zien. od = aantal oefendagen (5 min of meer).
function opnDossierVak() {
  try {
    const v = OPN_VAK.voortgang(); if (!v || !v.n) return null;
    const dag = (typeof S !== 'undefined' && S && S.dag) || {};
    return { n: v.n, p: Math.round(v.p || 0), d: (v.d || []).map(x => Math.round(x || 0)), h: v.h || 0, od: Object.values(dag).filter(s => s >= 300).length };
  } catch (e) { return null; }
}
