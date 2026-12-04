// Koppelpagina per kind: één link van de ouder, met een knop per app. De codes staan alleen in het #-deel van het adres
// (dat gaat niet naar een server). We openen alleen adressen van onze eigen apps. © 2026 Op Niveau
'use strict';
(function () {
  const NAAM = { rekenen: 'Rekenen op Niveau', taal: 'Taal op Niveau', topo: 'Topo op Niveau', typen: 'Typen op Niveau', woordjes: 'Woordjes op Niveau', engels: 'Engels op Niveau', geschiedenis: 'Geschiedenis op Niveau', verkeer: 'Verkeer op Niveau', natuur: 'Natuur & Techniek op Niveau', burgerschap: 'Burgerschap op Niveau' };
  const eigen = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)([a-z0-9-]*opniveau|[a-z0-9-]*-op-niveau|op-niveau)\.nl$|^groefsema1984\.github\.io$/.test(x.hostname) && /^[A-Z0-9-]{8,12}$/.test(x.searchParams.get('koppel') || ''); } catch (e) { return false; } };
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const h = new URLSearchParams(location.hash.slice(1)), naam = (h.get('n') || '').slice(0, 20);
  const apps = Object.keys(NAAM).filter(a => h.has(a) && eigen(h.get(a)));
  if (!apps.length) { document.getElementById('koppelen').classList.add('verborgen'); document.getElementById('kapot').classList.remove('verborgen'); return; }
  document.getElementById('hoi').textContent = naam ? `Hoi ${naam}!` : 'Hoi!';
  // bij meer apps: nummer per app en een vinkje bij de apps die op dit apparaat al zijn geopend
  const KEY = 'opniveau-koppel-geopend';
  let geopend = []; try { geopend = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
  const teken = () => {
    document.getElementById('appKnoppen').innerHTML = apps.map((a, i) => {
      const al = geopend.includes(h.get(a)), nr = apps.length > 1 ? `App ${i + 1} van ${apps.length}: ` : '';
      return `<p><a class="knop vol${al ? ' zacht' : ''}" data-link="${esc(h.get(a))}" href="${esc(h.get(a))}">${nr}${esc(NAAM[a])} ${al ? 'is geopend ✓' : 'openen'}</a></p>`;
    }).join('');
  };
  teken();
  document.getElementById('appKnoppen').addEventListener('click', e => {
    const k = e.target.closest('a[data-link]'); if (!k) return;
    if (!geopend.includes(k.dataset.link)) geopend.push(k.dataset.link);
    try { localStorage.setItem(KEY, JSON.stringify(geopend.slice(-20))); } catch (_) {}
  });
  if (apps.length > 1) document.getElementById('tikUitleg').textContent = `Je hebt ${apps.length} apps. Tik ze een voor een aan. Elke app wordt dan op dit apparaat gekoppeld.`;
  const ua = navigator.userAgent || '', ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios) document.getElementById('iosUitleg').textContent = apps.length > 1 ? 'Kom na het koppelen terug naar deze pagina voor de volgende app.' : '';
})();
