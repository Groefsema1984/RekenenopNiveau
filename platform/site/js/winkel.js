/* Op Niveau-app uit de App Store en Google Play (user-agent "OpNiveauApp", of ?winkel=1 in deze sessie).
   De winkels staan geen prijzen, kooplinks of aanmelden buiten de winkel om toe. Daarom in de app:
   - de voorpagina, prijzen en het ouderportaal gaan terug naar het startscherm van de app;
   - op de andere pagina's (privacy, voorwaarden, contact, over) verdwijnen de links naar prijzen, inloggen en aanmelden.
   In een gewone browser verandert er niets. Zelfde regel als winkelApp() in app/schil.js. */
(function () {
  var winkel = false;
  try {
    if (/[?&]winkel=1/.test(location.search)) sessionStorage.setItem('opn-winkel', '1');
    winkel = /OpNiveauApp/.test(navigator.userAgent || '') || sessionStorage.getItem('opn-winkel') === '1';
  } catch (e) { winkel = /OpNiveauApp/.test(navigator.userAgent || ''); }
  if (!winkel) return;
  var pad = location.pathname.replace(/\/+$/, '/');
  var start = '/app/?winkel=1';
  if (/\/(index\.html)?$/.test(pad) && !/\/app\/$/.test(pad) || /\/(prijzen|account)\.html$/.test(pad)) { location.replace(start); return; }
  document.documentElement.classList.add('winkel');
  function verberg() {
    var links = document.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) {
      var h = links[i].getAttribute('href') || '';
      if (/prijzen|account\.html|aanmelden|kopen/.test(h)) links[i].style.display = 'none';
      else if (h === './' || h === '/' || h === 'index.html' || /^\.\/#/.test(h) || /^#?(apps|hoe|scholen)$/.test(h)) links[i].setAttribute('href', start);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', verberg); else verberg();
})();
