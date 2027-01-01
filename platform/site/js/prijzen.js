// Keuze bij het aanmelden (account.html?aanmelden=1): Compleet of één vak, per maand of per jaar en aantal kinderen,
// met een overzicht van wat het kost. De keuze gaat mee naar het ouderportaal (KEUZE in portaal.js). © 2026 Op Niveau
'use strict';
(function () {
  const f = document.getElementById('kiezer'); if (!f) return;
  const VELD = { pakket: 'kPakket', plan: 'kPlan', n: 'kN' };   // eigen namen: het ouderportaal heeft verderop ook velden 'pakket' en 'plan'
  const kies = naam => f.querySelector(`input[name=${VELD[naam]}]:checked`).value;
  const extraVakken = [...f.querySelectorAll('input[name=kExtra]')];
  // Sander 9-12: nog maar twee keuzes. Compleet (alle vakken, ook die nog komen) staat bovenaan; of één vak los.
  const TOON = (window.OPNIVEAU || {}).toon, NAAM = { rekenen: 'Rekenen', taal: 'Taal', topo: 'Topo', engels: 'Engels', lezen: 'Begrijpend Lezen', natuur: 'Natuur & Techniek', burgerschap: 'Burgerschap', geschiedenis: 'Geschiedenis', verkeer: 'Verkeer', typen: 'Typen', digitaal: 'Digitaal' };
  const COMPLEET = Array.isArray(TOON) && TOON.includes('compleet');
  // de vakken die los kunnen (Typen los is de typcursus van €39, geen abonnement)
  const VAKKEN = ['rekenen', 'taal', 'topo', 'engels', 'lezen', 'natuur', 'burgerschap', 'geschiedenis', 'verkeer', 'digitaal'].filter(a => !Array.isArray(TOON) || TOON.includes(a));
  const IN_COMPLEET = VAKKEN.map(a => NAAM[a]).concat('Typen');
  const lijstTekst = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' en ' + l.at(-1) : l.join('');
  // van welke app-site komt de ouder? Dat vak staat klaar bij "Eén vak" (Sander 4-12)
  const BRON = (() => {
    const a = new URLSearchParams(location.search).get('app'); if (VAKKEN.includes(a)) return a;
    try { const h = new URL(document.referrer).hostname; return /rekenen/.test(h) ? 'rekenen' : /taal/.test(h) ? 'taal' : /topo/.test(h) ? 'topo' : /engels/.test(h) ? 'engels' : /lezen/.test(h) ? 'lezen' : null; } catch (e) { return null; }
  })();
  let soort = null, vak = null;   // soort: 'compleet' of 'een'
  if (COMPLEET) {
    const grid = f.querySelector('.pakketten');
    const box = document.createElement('div'); box.id = 'kKeuze';
    box.innerHTML = `<div class="grid pakketten">
        <label class="pakket app-c"><input type="radio" name="kSoort" value="compleet"><span><b>Compleet</b> <span class="status ok">aanbevolen</span><span class="prijs" data-prijs="compleet"></span><span class="zacht klein">Alle vakken: ${lijstTekst(IN_COMPLEET)}. Nieuwe vakken komen er vanzelf bij, zonder extra kosten.</span></span></label>
        <label class="pakket app-een"><input type="radio" name="kSoort" value="een"><span><b>Eén vak</b><span class="prijs" data-prijs="${VAKKEN[0]}"></span><span class="zacht klein">Wil uw kind maar één vak oefenen? Kies dan hieronder welk.</span></span></label>
      </div>
      <div id="kVakRij" class="verborgen"><p class="label">Welk vak?</p><div class="grid vakkeuze">${VAKKEN.map(a => `<label class="vink"><input type="radio" name="kVak" value="${a}"> <span><b>${NAAM[a]} op Niveau</b></span></label>`).join('')}</div></div>
      <p class="klein"><a href="account.html?aanmelden=1&amp;kopen=typen">Alleen de typcursus kopen (€39 eenmalig, geen abonnement) →</a></p>`;
    grid.before(box); grid.classList.add('verborgen');
    for (const v of extraVakken) { v.checked = false; v.closest('label').classList.add('verborgen'); }
    const kop = f.querySelector('.stapkop'); if (kop) kop.innerHTML = '<b>1</b> Kies Compleet of één vak';
  }
  const q = new URLSearchParams(location.search), eerder = typeof KEUZE !== 'undefined' ? KEUZE : {};
  const zet = (naam, w) => { const el = f.querySelector(`input[name=${VELD[naam]}][value="${String(w || '').replace(/[^a-z0-9]/g, '')}"]`); if (el) el.checked = true; };
  const zetVan = (naam, w) => { const el = f.querySelector(`input[name=${naam}][value="${String(w || '').replace(/[^a-z0-9]/g, '')}"]`); if (el) el.checked = true; };
  zet('pakket', q.get('pakket') || eerder.pakket); zet('plan', q.get('plan') || eerder.plan); zet('n', q.get('n') || eerder.n);
  if (COMPLEET) {
    // een los vak uit het adres of eerder gekozen: "Eén vak" met dat vak; al het andere (ook oude combinaties): Compleet
    const pk = q.get('pakket') || eerder.pakket, extra = q.get('extra') || (eerder.extra || []).join(',');
    const los = VAKKEN.includes(pk) && !extra;
    zetVan('kSoort', los ? 'een' : 'compleet');
    zetVan('kVak', los ? pk : BRON || VAKKEN[0]);
  } else {
    const eerderExtra = (q.get('extra') || (eerder.extra || []).join(',')).split(',');
    for (const v of extraVakken) if (eerderExtra.includes(v.value)) v.checked = true;
  }
  function vanKeuze() {
    soort = (f.querySelector('input[name=kSoort]:checked') || {}).value || 'compleet';
    if (!f.querySelector('input[name=kVak]:checked')) zetVan('kVak', VAKKEN[0]);
    vak = f.querySelector('input[name=kVak]:checked').value;
    document.getElementById('kVakRij').classList.toggle('verborgen', soort !== 'een');
    zet('pakket', soort === 'compleet' ? 'compleet' : vak);
    for (const v of extraVakken) v.checked = false;
  }
  function teken() {
    if (COMPLEET) vanKeuze();
    if (!TARIEVEN.pakketten[kies('pakket')][kies('plan')]) zet('plan', 'jaar');   // een pakket dat alleen per jaar kan
    const pakket = kies('pakket'), plan = kies('plan'), n = +kies('n'), per = plan === 'jaar' ? 'per jaar' : 'per maand';
    // Woordjes, Engels, Geschiedenis of Topo erbij kan alleen bij een ander pakket dan die app zelf (niet bij de keuze Compleet of één vak)
    for (const v of extraVakken) { const rij = v.closest('label'); rij.classList.toggle('verborgen', pakket === v.value || pakket === 'compleet' || COMPLEET);
      const pr = rij.querySelector('[data-extraprijs]'); if (pr) pr.textContent = `+${euroC(Math.round(parseFloat(TARIEVEN.extra[v.value][plan]) * 100))} ${per} per kind`; }
    const extra = COMPLEET || pakket === 'compleet' ? [] : extraVakken.filter(v => v.checked && v.value !== pakket).map(v => v.value).sort();
    for (const el of f.querySelectorAll('[data-prijs]')) { const pl = TARIEVEN.pakketten[el.dataset.prijs][plan] ? plan : 'jaar'; el.innerHTML = `${euroC(gezinsprijs(el.dataset.prijs, pl, 1).totaal)} <small>${pl === 'jaar' ? 'per jaar' : 'per maand'} per kind</small>`; }
    const g = gezinsprijs(pakket, plan, n, TARIEVEN, extra);
    const naam = COMPLEET ? (pakket === 'compleet' ? 'Compleet (alle vakken)' : `Alleen ${NAAM[pakket]}`) : PAKKETNAAM[pakket] + extra.map(x => ' + ' + EXTRAKORT[x]).join('');
    document.getElementById('keuzeTekst').textContent = `${naam}, ${per}, ${n} ${n === 1 ? 'kind' : 'kinderen'}.`;
    document.getElementById('opbouw').innerHTML = g.perKind.length > 1 ? g.perKind.map((c, i) =>
      `<div class="rij klein"><span class="ruimte">${i + 1}e kind${i ? ` (${Math.round(TARIEVEN.korting[i] * 100)}% korting)` : ''}</span><span>${euroC(c)}</span></div>`).join('') : '';
    document.getElementById('totaal').innerHTML = `${euroC(g.totaal)} <small>${per}</small>`;
    document.getElementById('planUitleg').textContent = plan === 'jaar'
      ? 'U betaalt één keer per jaar. Opzeggen kan altijd, maar het jaarbedrag wordt niet terugbetaald.'
      : 'U betaalt elke maand en kunt elke maand opzeggen.';
    if (pakket === 'compleet') document.getElementById('planUitleg').textContent += ' Alle vakken, ook Typen, gaan meteen open.';
    if (typeof KEUZE !== 'undefined') { Object.assign(KEUZE, { pakket, plan, n, extra }); try { sessionStorage.setItem('opniveau-keuze', JSON.stringify(KEUZE)); } catch (e) {} }
    // alleen op het aanmeldscherm de keuze in het adres zetten (niet bij inloggen of terugkomen van iDEAL: dan leest het portaal het adres nog)
    if (q.has('aanmelden')) try { history.replaceState(null, '', `account.html?aanmelden=1&pakket=${pakket}&plan=${plan}&n=${n}${extra.length ? '&extra=' + extra.join(',') : ''}${q.get('kopen') === 'typen' ? '&kopen=typen' : ''}${/^[a-z0-9-]{2,30}$/.test(q.get('van') || '') ? '&van=' + q.get('van') : ''}`); } catch (e) {} // van= laten staan: teller.js telt het daarna en haalt het zelf weg
  }
  f.addEventListener('change', teken);
  f.addEventListener('submit', e => e.preventDefault());
  teken();
})();
