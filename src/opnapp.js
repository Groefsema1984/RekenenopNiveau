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
// Het adres van het startscherm, met de voortgang van dit vak erbij (alleen getallen: niveau, procent, per onderdeel).
function opnStartUrl() {
  let u = OPN_APP ? OPN_START : 'https://op-niveau.nl/app/';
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
