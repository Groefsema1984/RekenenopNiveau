// Keuze bij het aanmelden (account.html?aanmelden=1): programma, per maand of per jaar en aantal kinderen,
// met een overzicht van wat het kost. De keuze gaat mee naar het ouderportaal (KEUZE in portaal.js). © 2026 Op Niveau
'use strict';
(function () {
  const f = document.getElementById('kiezer'); if (!f) return;
  const VELD = { pakket: 'kPakket', plan: 'kPlan', n: 'kN' };   // eigen namen: het ouderportaal heeft verderop ook velden 'pakket' en 'plan'
  const kies = naam => f.querySelector(`input[name=${VELD[naam]}]:checked`).value;
  const extraVakken = [...f.querySelectorAll('input[name=kExtra]')];
  // Staffel (OPNIVEAU.toon met Rekenen/Taal/Topo, later ook Engels en Begrijpend Lezen): ouders vinken apps aan; daaruit volgen pakket + extra.
  const TOON = (window.OPNIVEAU || {}).toon, NAAM = { rekenen: 'Rekenen', taal: 'Taal', topo: 'Topo', engels: 'Engels', lezen: 'Begrijpend Lezen', typen: 'Typen' };
  // Engels en Begrijpend Lezen tellen mee in de staffel en zitten in Compleet (Sander 7-12), zodra ze in OPNIVEAU.toon staan
  const ERBIJ = ['engels', 'lezen'].filter(a => Array.isArray(TOON) && TOON.includes(a));
  const KERN = ['rekenen', 'taal', 'topo'].concat(ERBIJ);
  const COMPLEET = Array.isArray(TOON) && TOON.includes('compleet');
  const appVakken = [];
  let GEEN = false, TYPEN_WEG = '';   // TYPEN_WEG: Typen ging net vanzelf uit ('maand' of 'app')
  // van welke app-site komt de ouder? Alleen die app vinken we vooraf aan (Sander 4-12); anders niets.
  const BRON = (() => {
    const a = new URLSearchParams(location.search).get('app'); if (['rekenen', 'taal', 'topo'].includes(a)) return a;
    try { const h = new URL(document.referrer).hostname; return /rekenen/.test(h) ? 'rekenen' : /taal/.test(h) ? 'taal' : /topo/.test(h) ? 'topo' : null; } catch (e) { return null; }
  })();
  if (Array.isArray(TOON) && TOON.includes('topo')) {
    const grid = f.querySelector('.pakketten'), apps = KERN.filter(a => TOON.includes(a)).concat(COMPLEET ? ['typen'] : []);
    const box = document.createElement('div'); box.className = 'grid pakketten'; box.id = 'kApps';
    box.innerHTML = apps.map(a => `<label class="pakket app-${{ rekenen: 'r', taal: 't', topo: 'o', engels: 'e', lezen: 'l', typen: 'ty' }[a]}"><input type="checkbox" name="kApp" value="${a}"><span><b>${NAAM[a]} op Niveau</b>${a === 'typen' ? `<span class="zacht klein">Alleen in Compleet (alle ${apps.length} apps, per jaar). Alleen de typcursus? Zie hieronder.</span>` : ''}</span></label>`).join('') +
      '<p class="zacht klein" id="kStaffel"></p>' + (COMPLEET ? '<p class="klein"><a href="account.html?aanmelden=1&amp;kopen=typen">Alleen de typcursus kopen (€39 eenmalig, geen abonnement) →</a></p>' : '');
    grid.before(box); grid.classList.add('verborgen');
    for (const v of extraVakken) v.closest('label').classList.add('verborgen');
    appVakken.push(...box.querySelectorAll('input[name=kApp]'));
    const kop = f.querySelector('.stapkop'); if (kop) kop.innerHTML = ERBIJ.length ? (COMPLEET ? `<b>1</b> Kies 1 tot ${KERN.length} apps, of alle ${KERN.length + 1}` : `<b>1</b> Kies 1 tot ${KERN.length} apps`) : COMPLEET ? '<b>1</b> Kies 1, 2 of 3 apps, of alle 4' : '<b>1</b> Kies 1, 2 of 3 apps';
  }
  // pakket en extra's uit de aangevinkte apps (alleen in de staffel)
  function vanApps(e) {
    // Typen alleen in Compleet: alle vier aan en per jaar. Kiest de ouder per maand of zet hij een andere app uit, dan gaat Typen uit.
    const ty = appVakken.find(v => v.value === 'typen');
    if (ty) {
      const doel = e && e.target;
      if (doel === ty && ty.checked) { for (const v of appVakken) v.checked = true; zet('plan', 'jaar'); TYPEN_WEG = ''; }
      else if (ty.checked && ((doel && doel.name === VELD.plan && kies('plan') === 'maand') || (doel && doel.name === 'kApp' && !doel.checked))) { ty.checked = false; TYPEN_WEG = doel.name === VELD.plan ? 'maand' : 'app'; }
      else if (ty.checked) zet('plan', 'jaar');
    }
    // met Engels of Begrijpend Lezen: Rekenen, Taal, Topo en een van die twee per jaar is vanzelf Compleet (€49), dan gaat alles open
    const aanK = x => appVakken.some(v => v.value === x && v.checked);
    const uitgezet = e && e.target && e.target.name === 'kApp' && !e.target.checked;   // net een app uitgezet: niet meteen alles weer aanzetten
    if (ty && ERBIJ.length && !ty.checked && !uitgezet && kies('plan') === 'jaar' && ['rekenen', 'taal', 'topo'].every(aanK) && ERBIJ.some(aanK)) { ty.checked = true; for (const v of appVakken) v.checked = true; }
    if (ty && ty.checked) { zet('pakket', 'compleet'); for (const v of extraVakken) v.checked = false; return; }
    const a = appVakken.filter(v => v.checked).map(v => v.value);
    GEEN = !a.length; if (GEEN) return;   // nog niets gekozen: geen prijs, en verder kan pas na een keuze
    // zelfde volgorde als pakketUitApps op de server: Rekenen + Taal = combi, anders Rekenen, Taal, Engels, Topo
    const pk = a.includes('rekenen') && a.includes('taal') ? 'combi' : a.includes('rekenen') ? 'rekenen' : a.includes('taal') ? 'taal' : a.includes('engels') ? 'engels' : a.includes('topo') ? 'topo' : 'lezen';
    const eigen = pk === 'combi' ? ['rekenen', 'taal'] : [pk];
    zet('pakket', pk);
    for (const v of extraVakken) v.checked = ['topo', 'engels', 'lezen'].includes(v.value) && !eigen.includes(v.value) && a.includes(v.value);
  }
  const q = new URLSearchParams(location.search), eerder = typeof KEUZE !== 'undefined' ? KEUZE : {};
  const zet = (naam, w) => { const el = f.querySelector(`input[name=${VELD[naam]}][value="${String(w || '').replace(/[^a-z0-9]/g, '')}"]`); if (el) el.checked = true; };
  zet('pakket', q.get('pakket') || eerder.pakket); zet('plan', q.get('plan') || eerder.plan); zet('n', q.get('n') || eerder.n);
  const eerderExtra = (q.get('extra') || (eerder.extra || []).join(',')).split(',');
  for (const v of extraVakken) if (eerderExtra.includes(v.value)) v.checked = true;
  // niets in het adres en niets eerder gekozen: alleen de app van de site waar de ouder vandaan komt, of niets
  const vrij = !q.get('pakket') && !eerder.pakket;
  if (appVakken.length && vrij) for (const v of appVakken) v.checked = v.value === BRON;
  else if (appVakken.length) {
    const pk = f.querySelector('input[name=kPakket]:checked'), p0 = pk ? pk.value : 'combi';
    const aan = p0 === 'compleet' ? KERN.concat('typen') : (p0 === 'combi' ? ['rekenen', 'taal'] : [p0]).concat(['topo', 'engels', 'lezen'].filter(x => eerderExtra.includes(x)));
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
    // Typen ging net uit (per maand gekozen of een andere app uitgezet): zeg dat, anders verdwijnt het vinkje ongemerkt
    const tyM = document.getElementById('typenWeg');
    if (tyM) { tyM.textContent = TYPEN_WEG && pakket !== 'compleet' && (TYPEN_WEG !== 'maand' || plan === 'maand') ? (TYPEN_WEG === 'maand'
      ? 'Let op: Typen staat nu uit. Typen kan alleen in het pakket Compleet, en dat betaalt u per jaar. Wilt u Typen erbij? Kies dan "per jaar" en vink Typen weer aan.'
      : 'Let op: Typen staat nu uit. Typen kan alleen in het pakket Compleet, samen met Rekenen, Taal en Topo. Wilt u Typen erbij? Vink Typen dan weer aan.') : '';
      tyM.classList.toggle('verborgen', !tyM.textContent); }
    const g = gezinsprijs(pakket, plan, n, TARIEVEN, extra);
    document.getElementById('keuzeTekst').textContent = `${PAKKETNAAM[pakket]}${extra.map(x => ' + ' + EXTRAKORT[x]).join('')}, ${per}, ${n} ${n === 1 ? 'kind' : 'kinderen'}.`;
    if (appVakken.length && GEEN) {
      document.getElementById('keuzeTekst').textContent = 'Kies hierboven een of meer apps. Dan ziet u meteen wat het kost.';
      document.getElementById('opbouw').innerHTML = ''; document.getElementById('totaal').innerHTML = '–';
      const st = document.getElementById('kStaffel'); if (st) st.innerHTML = '<a href="prijzen.html" target="_blank" rel="noopener">Bekijk alle prijzen</a>';
      document.getElementById('planUitleg').textContent = plan === 'jaar' ? 'U betaalt één keer per jaar. Opzeggen kan altijd, maar het jaarbedrag wordt niet terugbetaald.' : 'U betaalt elke maand en kunt elke maand opzeggen.';
      return;
    }
    if (appVakken.length) {
      const a = appVakken.filter(v => v.checked).map(v => NAAM[v.value]);
      document.getElementById('keuzeTekst').textContent = `${a.join(' + ')}, ${per}, ${n} ${n === 1 ? 'kind' : 'kinderen'}.`;
      const st = document.getElementById('kStaffel'), j = plan === 'jaar';
      if (st) st.innerHTML = '<a href="prijzen.html" target="_blank" rel="noopener">Bekijk alle prijzen</a>';
    }
    document.getElementById('opbouw').innerHTML = g.perKind.length > 1 ? g.perKind.map((c, i) =>
      `<div class="rij klein"><span class="ruimte">${i + 1}e kind${i ? ` (${Math.round(TARIEVEN.korting[i] * 100)}% korting)` : ''}</span><span>${euroC(c)}</span></div>`).join('') : '';
    document.getElementById('totaal').innerHTML = `${euroC(g.totaal)} <small>${per}</small>`;
    document.getElementById('planUitleg').textContent = plan === 'jaar'
      ? 'U betaalt één keer per jaar. Opzeggen kan altijd, maar het jaarbedrag wordt niet terugbetaald.'
      : 'U betaalt elke maand en kunt elke maand opzeggen.';
    if (pakket === 'compleet') document.getElementById('planUitleg').textContent += ` Compleet kan alleen per jaar. Alle ${['', '', '', '', 'vier', 'vijf', 'zes'][KERN.length + 1] || KERN.length + 1} de apps, ook Typen, gaan meteen open.`;
    if (typeof KEUZE !== 'undefined') { Object.assign(KEUZE, { pakket, plan, n, extra }); try { sessionStorage.setItem('opniveau-keuze', JSON.stringify(KEUZE)); } catch (e) {} }
    // alleen op het aanmeldscherm de keuze in het adres zetten (niet bij inloggen of terugkomen van iDEAL: dan leest het portaal het adres nog)
    if (q.has('aanmelden')) try { history.replaceState(null, '', `account.html?aanmelden=1&pakket=${pakket}&plan=${plan}&n=${n}${extra.length ? '&extra=' + extra.join(',') : ''}${q.get('kopen') === 'typen' ? '&kopen=typen' : ''}`); } catch (e) {}
  }
  f.addEventListener('change', teken);
  f.addEventListener('submit', e => e.preventDefault());
  teken();
})();
