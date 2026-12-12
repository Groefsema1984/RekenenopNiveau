// Koppelpagina per kind: één link van de ouder; alle gekochte vakken koppelen in één keer. De codes staan alleen in het #-deel van het adres
// (dat gaat niet naar een server). We openen alleen adressen van onze eigen apps. © 2026 Op Niveau
'use strict';
(function () {
  const NAAM = { rekenen: 'Rekenen op Niveau', taal: 'Taal op Niveau', topo: 'Topo op Niveau', typen: 'Typen op Niveau', woordjes: 'Woordjes op Niveau', engels: 'Engels op Niveau', geschiedenis: 'Geschiedenis op Niveau', verkeer: 'Verkeer op Niveau', natuur: 'Natuur & Techniek op Niveau', burgerschap: 'Burgerschap op Niveau', lezen: 'Begrijpend Lezen op Niveau' };
  const eigen = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)([a-z0-9-]*opniveau|[a-z0-9-]*-op-niveau|op-niveau)\.nl$|^groefsema1984\.github\.io$/.test(x.hostname) && /^[A-Z0-9-]{8,12}$/.test(x.searchParams.get('koppel') || ''); } catch (e) { return false; } };
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const inApp = /OpNiveauApp/.test(navigator.userAgent || '');
  // in de app komt een vak terug op koppel.html?verder=1; de codes bewaren we zolang in deze sessie (niet in het adres)
  let hTekst = location.hash.slice(1);
  // ook in de browser: koppelen gaat in één keer (vak voor vak, vanzelf terug naar deze pagina)
  const verder = /[?&]verder=1/.test(location.search);
  try { if (hTekst) sessionStorage.setItem('opn-koppel-hash', hTekst); if (!hTekst && verder) hTekst = sessionStorage.getItem('opn-koppel-hash') || ''; } catch (e) {}
  const h = new URLSearchParams(hTekst), naam = (h.get('n') || '').slice(0, 20);
  const LIVE = (window.OPNIVEAU || {}).vakken || ['rekenen', 'taal', 'topo', 'typen', 'engels', 'lezen', 'natuur', 'burgerschap'];   // nog niet gelanceerde vakken niet tonen
  const apps = Object.keys(NAAM).filter(a => LIVE.includes(a) && h.has(a) && eigen(h.get(a)));
  if (!apps.length) { document.getElementById('koppelen').classList.add('verborgen'); document.getElementById('kapot').classList.remove('verborgen'); return; }
  document.getElementById('hoi').textContent = naam ? `Hoi ${naam}!` : 'Hoi!';
  // Alles in één keer: deze pagina zet alle vakken met hun code klaar op dit apparaat (opn-vakken + opn-koppel-links)
  // en gaat meteen naar het startscherm. Er wordt niet meer vak voor vak heen en weer gesprongen. Elk vak koppelt zichzelf
  // stil op de achtergrond de eerste keer dat het kind het opent (het startscherm geeft de code dan mee). Al gekoppeld? Dan negeert het vak de code.
  const klaarzetten = () => {
    let vakken = {}, links = {};
    try { vakken = JSON.parse(localStorage.getItem('opn-vakken') || '{}') || {}; } catch (e) {}
    try { links = JSON.parse(localStorage.getItem('opn-koppel-links') || '{}') || {}; } catch (e) {}
    const nu = Date.now();
    apps.forEach(a => { const u = new URL(h.get(a)); vakken[a] = u.origin + u.pathname; links[a] = { c: u.searchParams.get('koppel'), t: nu }; });
    try {
      localStorage.setItem('opn-vakken', JSON.stringify(vakken));
      localStorage.setItem('opn-koppel-links', JSON.stringify(links));
      sessionStorage.removeItem('opn-koppel-keten'); sessionStorage.removeItem('opn-koppel-hash');
    } catch (e) {}
    try { history.replaceState(null, '', location.pathname); } catch (e) {}   // codes uit het adres
    location.replace(inApp ? 'app/?winkel=1&gekoppeld=1' : 'app/?gekoppeld=1');
  };
  document.getElementById('tikUitleg').textContent = 'Even geduld, we zetten al je vakken klaar…';
  document.getElementById('appKnoppen').innerHTML = '';
  document.getElementById('iosUitleg').textContent = '';
  // In de browser op een iPhone, iPad of Android met de Op Niveau-app in de winkel: eerst kort de keuze "Open in de app" tonen
  const uaK = navigator.userAgent || '', iosK = /iPad|iPhone|iPod/.test(uaK) || (/Macintosh/.test(uaK) && navigator.maxTouchPoints > 1);
  const W0 = typeof OP_NIVEAU_WINKELS === 'object' ? OP_NIVEAU_WINKELS : {}, winkel = iosK ? W0.ios : /Android/.test(uaK) ? W0.android : '';
  if (inApp || verder || !winkel) { klaarzetten(); return; }
  document.getElementById('tikUitleg').textContent = 'Tik op de knop. Al je vakken staan dan in één keer klaar op dit apparaat.';
  document.getElementById('appKnoppen').innerHTML = '<p><button class="knop vol" type="button" id="koppelAlles">Zet al mijn vakken klaar</button></p>';
  document.getElementById('koppelAlles').onclick = klaarzetten;
  // In de browser op een telefoon of tablet: knop om de koppellink in de Op Niveau-app te openen (als die er is).
  // Staat de app in de winkel (OP_NIVEAU_WINKELS in js/sociaal.js)? Dan bovenaan een grote knop, met de winkelknop eronder.
  const uaM = navigator.userAgent || '', iosM = /iPad|iPhone|iPod/.test(uaM) || (/Macintosh/.test(uaM) && navigator.maxTouchPoints > 1);
  if (iosM || /Android/.test(uaM)) {
    const W = typeof OP_NIVEAU_WINKELS === 'object' ? OP_NIVEAU_WINKELS : {}, url = iosM ? W.ios : W.android;
    const open = 'opniveau://koppel' + esc(location.hash);
    if (url) {
      const d = document.createElement('div'); d.className = 'inapp';
      d.innerHTML = '<p class="m0"><b>Heb je de Op Niveau-app op dit apparaat?</b> Tik dan hier. Alle vakken koppelen in één keer.</p>' +
        '<p><a class="knop vol" href="' + open + '">Open in de app</a></p>' +
        '<p class="klein m0">Nog geen app? Zet hem eerst op dit apparaat en tik daarna op deze link opnieuw.<br>' +
        '<a class="on-winkel" href="' + esc(url) + '" target="_blank" rel="noopener"><small>' + (iosM ? 'Download in de' : 'Ontdek het op') + '</small><b>' + (iosM ? 'App Store' : 'Google Play') + '</b></a></p>' +
        '<p class="klein zacht m0">Liever zonder app? Tik hieronder op de knop.</p>';
      const kop = document.getElementById('koppelen'); kop.insertBefore(d, kop.children[1] || null);
    } else {
      const p = document.createElement('p'); p.className = 'klein zacht';
      p.innerHTML = 'Heb je de Op Niveau-app al op dit apparaat? <a href="' + open + '">Open deze link dan in de app</a>.';
      document.getElementById('koppelen').appendChild(p);
    }
  }
})();
