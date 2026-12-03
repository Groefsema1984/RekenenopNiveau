// Keuze bij het aanmelden (account.html?aanmelden=1): programma, per maand of per jaar en aantal kinderen,
// met een overzicht van wat het kost. De keuze gaat mee naar het ouderportaal (KEUZE in portaal.js). © 2026 Op Niveau
'use strict';
(function () {
  const f = document.getElementById('kiezer'); if (!f) return;
  const VELD = { pakket: 'kPakket', plan: 'kPlan', n: 'kN' };   // eigen namen: het ouderportaal heeft verderop ook velden 'pakket' en 'plan'
  const kies = naam => f.querySelector(`input[name=${VELD[naam]}]:checked`).value;
  const extraVakken = [...f.querySelectorAll('input[name=kExtra]')];
  // Staffel (OPNIVEAU.toon met Rekenen/Taal/Topo): ouders vinken 1, 2 of 3 apps aan; daaruit volgen pakket + extra.
  const TOON = (window.OPNIVEAU || {}).toon, NAAM = { rekenen: 'Rekenen', taal: 'Taal', topo: 'Topo', typen: 'Typen' };
  const COMPLEET = Array.isArray(TOON) && TOON.includes('compleet');
  const appVakken = [];
  if (Array.isArray(TOON) && TOON.includes('topo')) {
    const grid = f.querySelector('.pakketten'), apps = ['rekenen', 'taal', 'topo'].filter(a => TOON.includes(a)).concat(COMPLEET ? ['typen'] : []);
    const box = document.createElement('div'); box.className = 'grid pakketten'; box.id = 'kApps';
    box.innerHTML = apps.map(a => `<label class="pakket app-${{ rekenen: 'r', taal: 't', topo: 'o', typen: 'ty' }[a]}"><input type="checkbox" name="kApp" value="${a}"><span><b>${NAAM[a]} op Niveau</b>${a === 'typen' ? '<span class="zacht klein">Alleen per jaar, samen met de andere drie: pakket Compleet</span>' : ''}</span></label>`).join('') +
      '<p class="zacht klein" id="kStaffel"></p>';
    grid.before(box); grid.classList.add('verborgen');
    for (const v of extraVakken) v.closest('label').classList.add('verborgen');
    appVakken.push(...box.querySelectorAll('input[name=kApp]'));
    const kop = f.querySelector('.stapkop'); if (kop) kop.innerHTML = COMPLEET ? '<b>1</b> Kies 1, 2 of 3 programma\'s, of alle 4' : '<b>1</b> Kies 1, 2 of 3 programma\'s';
  }
  // pakket en extra's uit de aangevinkte apps (alleen in de staffel)
  function vanApps(e) {
    // Typen alleen in Compleet: alle vier aan en per jaar. Kiest de ouder per maand of zet hij een andere app uit, dan gaat Typen uit.
    const ty = appVakken.find(v => v.value === 'typen');
    if (ty) {
      const doel = e && e.target;
      if (doel === ty && ty.checked) { for (const v of appVakken) v.checked = true; zet('plan', 'jaar'); }
      else if (ty.checked && ((doel && doel.name === VELD.plan && kies('plan') === 'maand') || (doel && doel.name === 'kApp' && !doel.checked))) ty.checked = false;
      else if (ty.checked) zet('plan', 'jaar');
    }
    if (ty && ty.checked) { zet('pakket', 'compleet'); for (const v of extraVakken) v.checked = false; return; }
    const a = appVakken.filter(v => v.checked).map(v => v.value);
    if (!a.length) { appVakken[0].checked = true; return vanApps(); }
    const pk = a.includes('rekenen') && a.includes('taal') ? 'combi' : a.includes('rekenen') ? 'rekenen' : a.includes('taal') ? 'taal' : 'topo';
    zet('pakket', pk);
    for (const v of extraVakken) v.checked = v.value === 'topo' && pk !== 'topo' && a.includes('topo');
  }
  const q = new URLSearchParams(location.search), eerder = typeof KEUZE !== 'undefined' ? KEUZE : {};
  const zet = (naam, w) => { const el = f.querySelector(`input[name=${VELD[naam]}][value="${String(w || '').replace(/[^a-z0-9]/g, '')}"]`); if (el) el.checked = true; };
  zet('pakket', q.get('pakket') || eerder.pakket); zet('plan', q.get('plan') || eerder.plan); zet('n', q.get('n') || eerder.n);
  const eerderExtra = (q.get('extra') || (eerder.extra || []).join(',')).split(',');
  for (const v of extraVakken) if (eerderExtra.includes(v.value)) v.checked = true;
  if (appVakken.length) {
    const pk = f.querySelector('input[name=kPakket]:checked'), p0 = pk ? pk.value : 'combi';
    const aan = p0 === 'compleet' ? ['rekenen', 'taal', 'topo', 'typen'] : (p0 === 'combi' ? ['rekenen', 'taal'] : [p0]).concat(eerderExtra.includes('topo') ? ['topo'] : []);
    for (const v of appVakken) v.checked = aan.includes(v.value);
  }
  function teken(e) {
    if (appVakken.length) vanApps(e);
    if (kies('pakket') === 'compleet') zet('plan', 'jaar');   // Compleet kan alleen per jaar
    const pakket = kies('pakket'), plan = kies('plan'), n = +kies('n'), per = plan === 'jaar' ? 'per jaar' : 'per maand';
    // Woordjes, Engels, Geschiedenis of Topo erbij kan alleen bij een ander pakket dan die app zelf
    for (const v of extraVakken) { const rij = v.closest('label'); rij.classList.toggle('verborgen', pakket === v.value || appVakken.length > 0);
      const pr = rij.querySelector('[data-extraprijs]'); if (pr) pr.textContent = `+${euroC(Math.round(parseFloat(TARIEVEN.extra[v.value][plan]) * 100))} ${per} per kind`; }
    const extra = extraVakken.filter(v => v.checked && v.value !== pakket).map(v => v.value).sort();
    for (const el of f.querySelectorAll('[data-prijs]')) { const pl = TARIEVEN.pakketten[el.dataset.prijs][plan] ? plan : 'jaar'; el.innerHTML = `${euroC(gezinsprijs(el.dataset.prijs, pl, 1).totaal)} <small>${pl === 'jaar' ? 'per jaar' : 'per maand'} per kind</small>`; }
    const g = gezinsprijs(pakket, plan, n, TARIEVEN, extra);
    document.getElementById('keuzeTekst').textContent = `${PAKKETNAAM[pakket]}${extra.map(x => ' + ' + EXTRAKORT[x]).join('')}, ${per}, ${n} ${n === 1 ? 'kind' : 'kinderen'}.`;
    if (appVakken.length) {
      const a = appVakken.filter(v => v.checked).map(v => NAAM[v.value]);
      document.getElementById('keuzeTekst').textContent = `${a.join(' + ')}, ${per}, ${n} ${n === 1 ? 'kind' : 'kinderen'}.`;
      const st = document.getElementById('kStaffel'), j = plan === 'jaar';
      if (st) st.textContent = (j ? 'Per kind: 1 programma €20, 2 programma\'s €35, alle 3 €45 per jaar.' : 'Per kind: 1 programma €2,50, 2 programma\'s €4, alle 3 €5 per maand.') + (COMPLEET ? ` Compleet, met Typen erbij: ${euroC(gezinsprijs('compleet', 'jaar', 1).totaal)} per jaar.` : '');
    }
    document.getElementById('opbouw').innerHTML = g.perKind.length > 1 ? g.perKind.map((c, i) =>
      `<div class="rij klein"><span class="ruimte">${i + 1}e kind${i ? ` (${Math.round(TARIEVEN.korting[i] * 100)}% korting)` : ''}</span><span>${euroC(c)}</span></div>`).join('') : '';
    document.getElementById('totaal').innerHTML = `${euroC(g.totaal)} <small>${per}</small>`;
    document.getElementById('planUitleg').textContent = plan === 'jaar'
      ? 'U betaalt één keer per jaar. Opzeggen kan altijd, maar het jaarbedrag wordt niet terugbetaald.'
      : 'U betaalt elke maand en kunt elke maand opzeggen.';
    if (pakket === 'compleet') document.getElementById('planUitleg').textContent += ' Compleet kan alleen per jaar. Typen gaat open na de bedenktijd van 14 dagen.';
    if (typeof KEUZE !== 'undefined') { Object.assign(KEUZE, { pakket, plan, n, extra }); try { sessionStorage.setItem('opniveau-keuze', JSON.stringify(KEUZE)); } catch (e) {} }
    // alleen op het aanmeldscherm de keuze in het adres zetten (niet bij inloggen of terugkomen van iDEAL: dan leest het portaal het adres nog)
    if (q.has('aanmelden')) try { history.replaceState(null, '', `account.html?aanmelden=1&pakket=${pakket}&plan=${plan}&n=${n}${extra.length ? '&extra=' + extra.join(',') : ''}${q.get('kopen') === 'typen' ? '&kopen=typen' : ''}`); } catch (e) {}
  }
  f.addEventListener('change', teken);
  f.addEventListener('submit', e => e.preventDefault());
  teken();
})();
