// Op Niveau · kwaliteitsdashboard voor directie, intern begeleider, kwaliteitsmedewerker en bestuur.
// © 2026 Op Niveau. Alle rechten voorbehouden.
// Werkt op één gegevensblok (zie demo.js voor de vorm). Zonder inlog toont het verzonnen voorbeeldgegevens.
// Anoniem door ontwerp: een leerling is een nummer in de groep; het bestuur ziet alleen totalen per school.
'use strict';
const KW = { data: null, tab: 'overzicht', groep: null, leerling: null, domein: 'alle', code: '' };
// het scholenplatform van Op Niveau (Supabase in de EU, functie `school`); ?server=… alleen voor de tests
const SERVER = new URLSearchParams(location.search).get('server') || 'https://pgdnappzbdlukhtjpkhk.supabase.co/functions/v1/school?app=rekenen';
const CODE_KEY = 'opn-kwaliteitscode';
const DOMS = [{ id: 'G', naam: 'Getallen' }, { id: 'V', naam: 'Verhoudingen' }, { id: 'M', naam: 'Meten en meetkunde' }, { id: 'B', naam: 'Verbanden' }];
const MAANDNAAM = { sep: 'september', okt: 'oktober', nov: 'november', dec: 'december', jan: 'januari', feb: 'februari', mrt: 'maart', apr: 'april', mei: 'mei', jun: 'juni', jul: 'juli' };
const MIN_GROEP = 5;   // kleinere aantallen tonen we niet apart (niemand mag herkenbaar zijn)

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = (x, d = 0) => x === null || x === undefined || isNaN(x) ? '–' : Number(x).toLocaleString('nl-NL', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = x => x === null || x === undefined || isNaN(x) ? '–' : nl(x) + '%';
const plus = (x, d) => x === null || x === undefined || isNaN(x) ? '–' : (x >= 0 ? '+' : '') + nl(x, d);
const tipVan = f => f.tip || ((typeof MISCONCEPTIES !== 'undefined' && MISCONCEPTIES.find(m => m.naam === f.naam)) || {}).tip || '';
const breedte = v => v === null || v === undefined || isNaN(v) ? 0 : Math.max(0, Math.min(100, Math.round(v)));
const datum = t => new Date(t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' });
const dagenGeleden = t => Math.floor((KW.data.peildatum - t) / 864e5);

// ---------- kleuren: één tint van licht naar donker voor 'hoeveel' (beheersing) ----------
function mengKleur(a, b, t) {
  const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), p = h(a), q = h(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const warmte = v => v === null || v === undefined ? '#F1F2F5' : mengKleur('#E9EEFA', '#16307A', Math.max(0, Math.min(1, v / 100)));

// ---------- beoordeling met tekst (nooit alleen kleur) ----------
function labelNiveau(g) {
  if (g.niveau === null || g.verwacht === null || g.niveau === undefined || g.verwacht === undefined) return '<span class="zacht">–</span>';
  const v = g.niveau - g.verwacht;
  if (v >= .2) return '<span class="lab goed">Boven verwachting</span>';
  if (v <= -.4) return '<span class="lab fout">Onder verwachting</span>';
  return '<span class="lab let">Rond verwachting</span>';
}
// Onder zoveel leerlingen met beide metingen schommelt de groeimaat sterk: dan een waarschuwing (ook in het docentdashboard).
const WEINIG_PAREN = 15;
function labelEffect(d) {
  if (d === null || d === undefined) return '<span class="zacht">–</span>';
  // bewust "groei" en niet "effect": zonder vergelijkingsgroep is dit geen bewijs dat de groei door de app komt
  if (d >= .8) return '<span class="lab goed">Grote groei</span>';
  if (d >= .5) return '<span class="lab goed">Duidelijke groei</span>';
  if (d >= .2) return '<span class="lab let">Kleine groei</span>';
  return '<span class="lab fout">Nauwelijks groei</span>';
}

// ---------- start ----------
function start() {
  const h = (location.hash || '').slice(1);
  if ($(`#tabs [data-tab="${h}"]`)) KW.tab = h;
  document.addEventListener('submit', e => { if (e.target.id === 'fCode') { e.preventDefault(); inloggen($('#code').value) } });
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) kies(b.dataset.tab) });
  document.addEventListener('click', klik);
  document.addEventListener('input', bespreekBewaar);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr.klik')) { e.preventDefault(); klik(e) } });
  document.addEventListener('change', e => { if (e.target.id === 'kiesGroep') { KW.groep = e.target.value; KW.leerling = null; teken() } });
  window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t !== KW.tab && $(`#tabs [data-tab="${t}"]`)) kies(t) });
  tooltip();
  let bewaard = ''; try { bewaard = sessionStorage.getItem(CODE_KEY) || '' } catch (e) {}
  if (new URLSearchParams(location.search).has('demo')) toonGegevens(kwDemoGegevens());
  else if (bewaard) inloggen(bewaard);
  else inlogScherm();
}
// ---------- inloggen met de kwaliteitscode (school) of de bestuurscode ----------
function inlogScherm(fout) {
  KW.data = null; KW.kd = null; $('#tabs').classList.add('verborgen'); $('#demoband').classList.add('verborgen');
  $('#schoolNaam').textContent = ''; $('#kopSub').textContent = '';
  $('#inhoud').innerHTML = `<section class="kaart smal mt">
    <h1>Kwaliteitsdashboard</h1>
    <p>Voor directie, intern begeleider en kwaliteitsmedewerker (kwaliteitscode van de school) en voor het bestuur (bestuurscode).</p>
    <form id="fCode"><label class="label" for="code">Uw code</label>
      <input type="password" id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KU-ABCDE-FGHJK" required>
      ${fout ? `<p class="fouttekst" role="alert">${esc(fout)}</p>` : ''}
      <p class="rij mt"><button class="knop" type="submit">Inloggen</button><a class="knop zacht" href="?demo#overzicht">Bekijk een voorbeeld</a></p></form>
    <p class="privacy mt"><span><b>Anoniem door ontwerp.</b> U ziet leerlingen als nummers in hun groep. Namen staan niet op onze server. Het bestuur ziet alleen totalen per school.</span></p>
  </section>`;
  const c = $('#code'); if (c) c.focus();
}
async function inloggen(code) {
  code = String(code || '').trim(); if (!code) return;
  if (/^demo$/i.test(code)) return toonGegevens(kwDemoGegevens());
  const bestuur = /^BS/i.test(code.replace(/[^A-Za-z0-9]/g, ''));
  $('#inhoud').innerHTML = '<p class="zacht mt">Gegevens ophalen…</p>';
  try {
    const j = await vraag(bestuur ? { actie: 'bestuur', bestuurscode: code } : { actie: 'kwaliteit', kwaliteitscode: code });
    KW.code = code; try { sessionStorage.setItem(CODE_KEY, code) } catch (e) {}
    toonGegevens(j);
  } catch (e) { try { sessionStorage.removeItem(CODE_KEY) } catch (x) {} inlogScherm(e.message) }
}
async function vraag(body) {
  let r; try { r = await fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }) }
  catch (e) { throw new Error('Geen verbinding met de server. Probeer het later opnieuw.') }
  const j = await r.json().catch(() => ({ ok: false, fout: 'De server gaf geen geldig antwoord.' }));
  if (!j.ok) throw new Error(j.fout || 'Er ging iets mis.');
  return j;
}
function uitloggen() { try { sessionStorage.removeItem(CODE_KEY) } catch (e) {} KW.code = ''; KW.tab = 'overzicht'; history.replaceState(null, '', location.pathname); inlogScherm() }
function toonGegevens(d) {
  KW.data = d; KW.leerling = null;
  const bestuur = d.rol === 'bestuur';
  $('#tabs').classList.remove('verborgen');
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('verborgen', bestuur ? !['bestuur', 'downloaden'].includes(b.dataset.tab) : (b.dataset.tab === 'bestuur' && !d.bestuur)));
  $('#schoolNaam').textContent = bestuur ? d.bestuur.naam : d.school.naam;
  $('#kopSub').textContent = 'Rekenen' + (d.schooljaar ? ' · schooljaar ' + d.schooljaar : '') + ' · peildatum ' + datum(d.peildatum);
  $('#demoband').classList.toggle('verborgen', !d.demo);
  $('#uitlog').classList.toggle('verborgen', !!d.demo && !KW.code);
  KW.groep = d.groepen && d.groepen.length ? d.groepen[0].naam : null;
  const zichtbaar = t => !$(`#tabs [data-tab="${t}"]`).classList.contains('verborgen');
  kies(zichtbaar(KW.tab) ? KW.tab : bestuur ? 'bestuur' : 'overzicht');
}
function kies(tab) {
  KW.tab = tab; history.replaceState(null, '', '#' + tab);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('aan', b.dataset.tab === tab));
  teken(); $('#inhoud').focus({ preventScroll: true }); window.scrollTo(0, 0);
}
function klik(e) {
  const t = e.target.closest('[data-actie]'); if (!t) return;
  const a = t.dataset.actie, w = t.dataset.waarde;
  if (a === 'groep') { KW.groep = w; KW.leerling = null; kies('groepen') }
  else if (a === 'leerlingenVan') { KW.groep = w; KW.leerling = null; kies('leerlingen') }
  else if (a === 'leerling') { KW.leerling = KW.leerling === w ? null : w; teken() }
  else if (a === 'domein') { KW.domein = w; teken() }
  else if (a === 'tab') kies(w);
  else if (a === 'csvGroepen') downloadCsv('groepen');
  else if (a === 'csvLeerlingen') downloadCsv('leerlingen');
  else if (a === 'csvBestuur') downloadCsv('bestuur');
  else if (a === 'print') window.print();
  else if (a === 'uitloggen') uitloggen();
  else if (a === 'naarDownloaden') kies('downloaden');
  else if (a === 'codeVervang') codeVervangen();
}
// Wisdatum: vanaf 30 dagen ervoor een seintje bovenaan, zodat de school eerst kan downloaden wat ze wil bewaren.
const WIS_SEINTJE_DAGEN = 30;
function wisDagen() {
  const w = KW.data && KW.data.school && KW.data.school.wissen_op;
  if (!w) return null;
  return Math.ceil((new Date(w + 'T00:00:00') - new Date(KW.data.peildatum || Date.now())) / 864e5);
}
function wisSeintje() {
  const n = wisDagen();
  if (n === null || n > WIS_SEINTJE_DAGEN) return '';
  return `<section class="kaart wisseintje geenprint" role="status"><b>Let op: op ${datum(KW.data.school.wissen_op + 'T12:00:00')} worden alle gegevens van ${esc(KW.data.school.naam)} gewist.</b> Zo staat het in de afspraken. Download vóór die datum wat u wilt bewaren. ${KW.tab === 'downloaden' ? '' : '<button class="knop klein" type="button" data-actie="naarDownloaden">Naar downloaden</button>'}</section>`;
}
function teken() {
  if (!KW.data) return;
  const f = { overzicht, groepen, leerlingen, denkfouten, kerndoelen, effect, bestuur, downloaden }[KW.tab];
  $('#inhoud').innerHTML = `<div class="printkop"><h1>${esc(KW.data.school ? KW.data.school.naam : KW.data.bestuur.naam)} · kwaliteitsdashboard rekenen</h1><p>${KW.data.schooljaar ? 'Schooljaar ' + esc(KW.data.schooljaar) + ', ' : ''}peildatum ${datum(KW.data.peildatum)}</p></div>` + wisSeintje() + f();
}

// ---------- tooltip: alles met data-tip krijgt bij aanwijzen een uitleg ----------
function tooltip() {
  const tip = $('#tip');
  const toon = (el, x, y) => { tip.innerHTML = el.dataset.tip; tip.hidden = false; const r = tip.getBoundingClientRect();
    tip.style.left = Math.min(window.innerWidth - r.width - 8, x + 14) + 'px'; tip.style.top = Math.max(8, y - r.height - 12) + 'px' };
  document.addEventListener('mousemove', e => { const el = e.target.closest('[data-tip]'); if (el) toon(el, e.clientX, e.clientY); else tip.hidden = true });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) { const r = el.getBoundingClientRect(); toon(el, r.left, r.top) } });
  document.addEventListener('focusout', () => { tip.hidden = true });
}

// =====================================================================================
// Overzicht: de hele school in één blik
// =====================================================================================
function overzicht() {
  const d = KW.data, k = d.kpi;
  if (!d.groepen.length) return `<div class="paginakop"><div><h1>Overzicht school</h1></div></div><section class="kaart"><p class="leeg">Er zijn nog geen groepen.</p></section>`;
  const aandacht = d.groepen.filter(g => g.n && (g.niveau - g.verwacht <= -.4 || g.actief / g.n < .85 || (g.actief && g.groei < .4)));
  return `
  <div class="paginakop"><div><h1>Overzicht school</h1><p>Alles wat leerkrachten per groep zien, hier voor de hele school.</p></div></div>
  <div class="tegels">
    ${tegel('Leerlingen actief', `${nl(k.actief)} <small>van ${nl(k.leerlingen)}</small>`, 'oefenden de afgelopen vier weken')}
    ${tegel('Oefentijd per week', `${nl(k.minWeek)} <small>min</small>`, 'gemiddeld per actieve leerling')}
    ${tegel('Niveaus omhoog', nl(k.niveausOmhoog), 'samen, sinds het begin van het schooljaar')}
    ${tegel('Groei start- en eindmeting', plus(k.effect && k.effect.d, 2), k.effect && k.effect.d !== null ? `groeimaat (d), ${nl(k.effect.n)} leerlingen met beide metingen` : 'nog geen start- en eindmeting van genoeg leerlingen')}
  </div>
  <div class="raster2">
    <section class="kaart">
      <h2>Beheersing per groep en domein</h2>
      <p class="uitleg">Percentage leerlingen dat het domein op het eigen niveau beheerst (70% of meer goed). Hoe donkerder, hoe beter.</p>
      ${heatmap(d.groepen)}
      <div class="legenda"><span>0%</span><i class="schaal"></i><span>100%</span></div>
    </section>
    <section class="kaart">
      <h2>Groei per groep</h2>
      <p class="uitleg">Gemiddeld aantal niveaus omhoog sinds september. Klik op een groep voor details.</p>
      ${groeiBalken(d.groepen)}
    </section>
  </div>
  <div class="raster2 mt">
    <section class="kaart">
      <h2>Aandacht nodig</h2>
      <p class="uitleg">Groepen die onder de verwachting zitten, weinig oefenen of weinig groeien. Een startpunt voor de groepsbespreking.</p>
      ${aandacht.length ? aandacht.map(g => `<div class="signaal"><span class="ruimte"><b>${esc(g.naam)}</b><br><span class="klein zacht">${redenen(g).join(' · ')}</span></span>
        <button class="knop zacht" type="button" data-actie="groep" data-waarde="${esc(g.naam)}">Bekijk</button></div>`).join('') : '<p class="leeg">Geen groepen met signalen.</p>'}
    </section>
    <section class="kaart">
      <h2>Vaakste denkfouten schoolbreed</h2>
      <p class="uitleg">Achter elke fout zit een denkfout. Deze komen in meerdere groepen terug.</p>
      ${d.denkfouten.slice(0, 4).map(f => `<div class="signaal"><span class="ruimte"><b>${esc(f.naam)}</b><br><span class="klein zacht">${f.groepen.map(esc).join(', ')}</span></span><span class="klein zacht">${nl(f.aantal)}×</span></div>`).join('') || '<p class="leeg">Nog geen denkfouten gevonden.</p>'}
      <p class="mt"><button class="knop zacht" type="button" data-actie="tab" data-waarde="denkfouten">Alle denkfouten met tips</button></p>
    </section>
  </div>`;
}
function tegel(label, waarde, sub) { return `<div class="tegel"><span class="label">${label}</span><span class="waarde">${waarde}</span><span class="sub">${sub}</span></div>` }
function redenen(g) {
  const r = [];
  if (g.niveau - g.verwacht <= -.4) r.push(`gemiddeld niveau ${nl(g.niveau, 1)}, verwacht ${nl(g.verwacht, 1)}`);
  if (g.actief / g.n < .85) r.push(`${g.n - g.actief} van ${g.n} leerlingen niet actief`);
  if (g.actief && g.groei < .4) r.push(`groei ${nl(g.groei, 2)} niveau`);
  if (g.signalen >= 4) r.push(`${g.signalen} leerlingen met een signaal`);
  return r;
}

// ---------- heatmap groep × domein ----------
function heatmap(groepen) {
  const lw = 78, cw = 92, ch = 30, gap = 2, top = 26, W = lw + DOMS.length * (cw + gap), H = top + groepen.length * (ch + gap);
  let s = `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Beheersing per groep en domein">`;
  DOMS.forEach((d, j) => { s += `<text x="${lw + j * (cw + gap) + cw / 2}" y="16" text-anchor="middle">${d.id === 'M' ? 'Meten' : d.naam}</text>` });
  groepen.forEach((g, i) => {
    const y = top + i * (ch + gap);
    s += `<text x="0" y="${y + ch / 2 + 4}" class="ink">${esc(g.naam)}</text>`;
    DOMS.forEach((d, j) => {
      const v = g.beheersing[d.id], x = lw + j * (cw + gap);
      s += `<g data-tip="<b>${esc(g.naam)} · ${d.naam}</b><br>${v === null || v === undefined ? 'Nog geen gegevens' : v + '% van de leerlingen beheerst dit op eigen niveau'}" tabindex="0" data-actie="groep" data-waarde="${esc(g.naam)}">
        <rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="4" fill="${warmte(v)}"/>
        <text x="${x + cw / 2}" y="${y + ch / 2 + 4}" text-anchor="middle" class="${v > 55 ? 'wit' : 'ink'}">${pct(v)}</text></g>`;
    });
  });
  return s + '</svg>';
}

// ---------- horizontale balken: groei per groep ----------
function groeiBalken(groepen) {
  const lw = 78, bw = 300, bh = 18, gap = 12, top = 8, max = Math.max(1.2, ...groepen.map(g => g.groei || 0)), W = lw + bw + 60, H = top + groepen.length * (bh + gap) + 20;
  const sx = v => lw + v / max * bw;
  let s = `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Groei in niveaus per groep">`;
  for (let t = 0; t <= max + 1e-9; t += .5) s += `<line class="rasterlijn" x1="${sx(t)}" x2="${sx(t)}" y1="${top - 4}" y2="${H - 18}"/><text x="${sx(t)}" y="${H - 4}" text-anchor="middle">${nl(t, 1)}</text>`;
  groepen.forEach((g, i) => {
    const y = top + i * (bh + gap), w = Math.max(4, sx(g.groei || 0) - lw);
    s += `<g data-tip="<b>${esc(g.naam)}</b><br>Gemiddeld ${nl(g.groei, 2)} niveau omhoog<br>${g.actief} van ${g.n} leerlingen actief" data-actie="groep" data-waarde="${esc(g.naam)}" tabindex="0">
      <rect class="raak" x="0" y="${y - gap / 2}" width="${W}" height="${bh + gap}"/>
      <text x="0" y="${y + bh / 2 + 4}" class="ink">${esc(g.naam)}</text>
      <path d="M${lw},${y} h${w - 4} a4,4 0 0 1 4,4 v${bh - 8} a4,4 0 0 1 -4,4 h-${w - 4} z" class="f-bar"/>
      <text x="${lw + w + 6}" y="${y + bh / 2 + 4}" class="ink">${nl(g.groei, 2)}</text></g>`;
  });
  return s + '</svg>';
}

// =====================================================================================
// Groepen: alle groepen naast elkaar, en één groep in detail
// =====================================================================================
function groepen() { return groepenBasis() + bespreking() }
// ---------- groepsbespreking (datateam-cyclus, Schildkamp & Poortman): wat valt op, waardoor, wat doen we, wanneer kijken we weer ----------
// De antwoorden blijven alleen op dit apparaat (localStorage), nooit op de server: anoniem door ontwerp.
const BESPREEK_VELDEN = [['oorzaak', 'Waardoor komt dit, denken we?', 'Bijvoorbeeld: breuken nog niet behandeld in de methode'],
  ['aanpak', 'Wat gaan we doen?', 'Bijvoorbeeld: 2 keer per week 10 minuten verlengde instructie breuken voor het groepje met dit signaal'],
  ['opnieuw', 'Wanneer kijken we opnieuw, en waarnaar?', 'Bijvoorbeeld: na 4 weken, beheersing breuken in deze groep']];
const bespreekSleutel = g => 'opn-bespreking-' + ((KW.data.school && KW.data.school.prefix) || (KW.data.school && KW.data.school.naam) || 'school') + '-' + g;
function bespreekLees(g) { try { return JSON.parse(localStorage.getItem(bespreekSleutel(g)) || '{}') } catch (e) { return {} } }
function bespreking() {
  const d = KW.data, g = d.groepen.find(x => x.naam === KW.groep) || d.groepen[0];
  if (!g || d.rol === 'bestuur') return '';
  const r = redenen(g), b = bespreekLees(g.naam);
  return `<section class="kaart bespreking"><h2>Groepsbespreking ${esc(g.naam)}</h2>
    <p class="uitleg">Vier vragen voor het overleg met de leerkracht, bijvoorbeeld bij het tussengesprek na 6 weken. Zo wordt een cijfer een afspraak.</p>
    <h3>1. Wat valt op?</h3>
    ${r.length ? `<ul>${r.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="klein">Niets bijzonders: deze groep zit rond de verwachting, is actief en groeit.</p>'}
    ${BESPREEK_VELDEN.map(([k, vraag, voorbeeld], i) => `<label class="bespreekvraag"><b>${i + 2}. ${vraag}</b>
      <textarea rows="2" maxlength="600" data-bespreek="${k}" data-groep="${esc(g.naam)}" placeholder="${esc(voorbeeld)}">${esc(b[k] || '')}</textarea></label>`).join('')}
    <p class="klein zacht">Dit wordt alleen op dit apparaat bewaard, niet op de server. Schrijf geen namen van leerlingen op; gebruik nummers. Afdrukken kan met Ctrl+P (op een Mac: Cmd+P).</p></section>`;
}
function bespreekBewaar(e) {
  const t = e.target.closest('textarea[data-bespreek]'); if (!t) return;
  const g = t.dataset.groep, b = bespreekLees(g); b[t.dataset.bespreek] = t.value.slice(0, 600); b.tijd = Date.now();
  try { localStorage.setItem(bespreekSleutel(g), JSON.stringify(b)) } catch (x) {}
}
// "Opvallend": hooguit twee korte zinnen per groep, gemaakt uit de cijfers die er al staan (geen nieuwe gegevens).
// Bedoeld als begin van de groepsbespreking, niet als oordeel.
function opvallend(g, school) {
  const z = [];
  if (g.niveau !== null && g.verwacht !== null && g.niveau < g.verwacht - .5) z.push('Het gemiddelde niveau ligt onder wat bij dit leerjaar past.');
  const achter = DOMS.map(dm => ({ dm, g: g.beheersing[dm.id], s: school[dm.id] })).filter(x => x.g !== null && x.s !== null && x.g <= x.s - 20).sort((a, b) => (a.g - a.s) - (b.g - b.s))[0];
  if (achter) z.push(`${achter.dm.naam} blijft achter: ${achter.g}% beheerst, tegen ${achter.s}% in de hele school.`);
  if (g.n >= MIN_GROEP && g.actief / g.n < .6) z.push(`Minder dan zes op de tien leerlingen oefenden de afgelopen vier weken (${g.actief} van ${g.n}).`);
  if (g.signalen >= 3) z.push(`${g.signalen} leerlingen hebben een signaal, zoals vastlopen of snel klikken.`);
  return z.slice(0, 2);
}
function groepenBasis() {
  const d = KW.data, g = d.groepen.find(x => x.naam === KW.groep) || d.groepen[0];
  if (!g) return '<section class="kaart"><p class="leeg">Er zijn nog geen groepen.</p></section>';
  const lln = d.leerlingen.filter(l => l.groep === g.naam);
  return `
  <div class="paginakop"><div><h1>Groepen</h1><p>Groepen naast elkaar. Kies een groep voor het verloop over het schooljaar.</p></div></div>
  <section class="kaart"><div class="tabel"><table>
    <thead><tr><th>Groep</th><th class="getal">Leerlingen</th><th class="getal">Actief</th><th class="getal">Min. per week</th><th class="getal">Gem. niveau</th><th>Ten opzichte van verwachting</th><th class="getal">Groei</th><th class="getal">Signalen</th></tr></thead>
    <tbody>${d.groepen.map(x => `<tr class="klik${x.naam === g.naam ? ' gekozen' : ''}" tabindex="0" data-actie="groep" data-waarde="${esc(x.naam)}">
      <td><b>${esc(x.naam)}</b></td><td class="getal">${x.n}</td><td class="getal">${x.actief}</td><td class="getal">${x.minWeek}</td>
      <td class="getal">${nl(x.niveau, 1)}</td><td>${labelNiveau(x)}</td><td class="getal">${plus(x.groei, 2)}</td><td class="getal">${x.signalen}</td></tr>`).join('')}</tbody>
  </table></div></section>
  ${(z => z.length ? `<section class="kaart opvallend"><h2>Opvallend in ${esc(g.naam)}</h2><ul class="klein">${z.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="klein zacht">Gemaakt uit de cijfers hieronder. Een begin voor de groepsbespreking, geen oordeel.</p></section>` : `<section class="kaart opvallend"><h2>Opvallend in ${esc(g.naam)}</h2><p class="klein">Niets dat er duidelijk uitspringt. Kijk voor de details hieronder.</p></section>`)(opvallend(g, d.beheersing || {}))}
  <div class="raster2">
    <section class="kaart">
      <h2>${esc(g.naam)}: gemiddeld niveau</h2>
      <p class="uitleg">Verloop per maand, naast het niveau dat bij dit leerjaar past.</p>
      ${verloopLijn(g.verloop, g.verwacht, d.maanden, g.naam)}
      <div class="legenda"><span><i class="lijn"></i>${esc(g.naam)}</span><span><i class="ref"></i>Verwacht voor leerjaar</span></div>
    </section>
    <section class="kaart">
      <h2>${esc(g.naam)}: beheersing per domein</h2>
      <p class="uitleg">Percentage leerlingen dat het domein op het eigen niveau beheerst.</p>
      ${domeinBalken(g.beheersing)}
      <p class="mt klein zacht">${g.toetsen} niveautoetsen gehaald · ${g.zekerFout}× zeker én fout (wijst op een hardnekkige denkfout)</p>
      <p><button class="knop zacht" type="button" data-actie="leerlingenVan" data-waarde="${esc(g.naam)}">Leerlingen van ${esc(g.naam)}</button></p>
    </section>
  </div>
  <section class="kaart mt"><h2>Signalen in ${esc(g.naam)}</h2>
    ${lln.filter(l => l.signalen.length).map(l => `<div class="signaal"><span class="ruimte"><b>Nummer ${l.nr}</b> · <span class="klein">${l.signalen.map(esc).join(' · ')}</span></span></div>`).join('') || '<p class="leeg">Geen signalen.</p>'}
  </section>`;
}
function verloopLijn(reeks, verwacht, maanden, naam) {
  const W = 460, H = 220, l = 36, r = 14, t = 12, b = 28;
  const pt = reeks.map((v, i) => [i, v]).filter(p => p[1] !== null && p[1] !== undefined);
  if (!pt.length) return '<p class="leeg">Nog geen gegevens over het niveau.</p>';
  const alle = pt.map(p => p[1]).concat(verwacht === null || verwacht === undefined ? [] : [verwacht]), lo = Math.floor(Math.min(...alle) - .3), hi = Math.ceil(Math.max(...alle) + .3);
  const sx = i => l + i * (W - l - r) / Math.max(1, maanden.length - 1), sy = v => t + (hi - v) / (hi - lo) * (H - t - b);
  let s = `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gemiddeld niveau per maand">`;
  for (let v = lo; v <= hi; v++) s += `<line class="rasterlijn" x1="${l}" x2="${W - r}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${l - 8}" y="${sy(v) + 4}" text-anchor="end">${v}</text>`;
  maanden.forEach((m, i) => { s += `<text x="${sx(i)}" y="${H - 8}" text-anchor="middle">${m}</text>` });
  if (verwacht !== null && verwacht !== undefined) s += `<line x1="${l}" x2="${W - r}" y1="${sy(verwacht)}" y2="${sy(verwacht)}" class="l-ref" stroke-width="2" stroke-dasharray="5 4"/>`;
  s += `<polyline points="${pt.map(([i, v]) => sx(i) + ',' + sy(v)).join(' ')}" fill="none" class="l-na" stroke-width="2" stroke-linejoin="round"/>`;
  pt.forEach(([i, v]) => { s += `<g data-tip="<b>${esc(naam)} · ${MAANDNAAM[maanden[i]] || maanden[i]}</b><br>Gemiddeld niveau ${nl(v, 1)}${verwacht === null || verwacht === undefined ? '' : '<br>Verwacht ' + nl(verwacht, 1)}" tabindex="0">
    <circle cx="${sx(i)}" cy="${sy(v)}" r="12" class="raak"/><circle cx="${sx(i)}" cy="${sy(v)}" r="4.5" class="f-na" stroke="#fff" stroke-width="2"/></g>` });
  return s + '</svg>';
}
function domeinBalken(beh) {
  return `<table><tbody>${DOMS.map(d => `<tr><td>${d.naam}</td><td class="getal">${pct(beh[d.id])}</td><td><span class="mini breed" data-tip="${d.naam}: ${pct(beh[d.id])} beheerst">${'<i data-w="' + breedte(beh[d.id]) + '"></i>'}</span></td></tr>`).join('')}</tbody></table>`;
}

// =====================================================================================
// Leerlingen: per nummer, zonder naam
// =====================================================================================
function leerlingen() {
  const d = KW.data, lln = d.leerlingen.filter(l => l.groep === KW.groep);
  const gek = lln.find(l => String(l.nr) === KW.leerling);
  return `
  <div class="paginakop"><div><h1>Leerlingen</h1><p>Voortgang per leerling, over het hele schooljaar.</p></div><span class="ruimte"></span>
    <label class="rij klein">Groep <select id="kiesGroep">${d.groepen.map(g => `<option${g.naam === KW.groep ? ' selected' : ''}>${esc(g.naam)}</option>`).join('')}</select></label></div>
  <p class="privacy"><span><b>Zonder naam.</b> Op de server staat van een leerling alleen een nummer in de groep. Welk kind bij welk nummer hoort, staat op de naamlijst van de leerkracht. Zo zijn deze gegevens voor een buitenstaander niets waard.</span></p>
  ${gek ? leerlingDetail(gek) : ''}
  <section class="kaart mt"><div class="tabel"><table>
    <thead><tr><th class="getal">Nr</th><th class="getal">Start</th><th class="getal">Nu</th><th>Ten opzichte van het leerjaar</th><th class="getal">Groei</th><th class="getal">Min. per week</th>${DOMS.map(x => `<th>${x.id === 'M' ? 'Meten' : x.naam}</th>`).join('')}<th>Laatst geoefend</th><th>Signalen</th></tr></thead>
    <tbody>${lln.map(l => `<tr class="klik${String(l.nr) === KW.leerling ? ' gekozen' : ''}" tabindex="0" data-actie="leerling" data-waarde="${l.nr}">
      <td class="getal"><b>${l.nr}</b></td><td class="getal">${nl(l.niveauStart, 1)}</td><td class="getal">${nl(l.niveau, 1)}</td><td class="klein">${leerjaarTekst(l.niveau, l.groep)}</td><td class="getal">${plus(l.groei, 1)}</td><td class="getal">${l.minWeek}</td>
      ${DOMS.map(x => `<td class="klein"><span class="mini"><i data-w="${breedte(l.beheersing[x.id])}"></i></span>${pct(l.beheersing[x.id])}</td>`).join('')}
      <td class="klein">${laatst(l.laatst)}</td><td class="klein">${l.signalen.length ? `<span class="lab let" tabindex="0" data-tip="${l.signalen.map(esc).join('<br>')}">${l.signalen.length === 1 ? '1 signaal' : l.signalen.length + ' signalen'}</span>` : ''}</td></tr>`).join('')}</tbody>
  </table></div></section>`;
}
// Niveau ten opzichte van het leerjaar (rekenexpert 14-12): niveau = groep - 2; 5 richting 1F, 6 richting 1S,
// 7-8 vo-niveau (richting 2F), 9-12 havo/vwo (richting 3F). Boven of onder pas bij een heel niveau verschil.
// Nooit "heeft 1S gehaald" of "loopt achter": de app oefent, het is geen referentietoets.
function leerjaarTekst(niv, groep) {
  const n=Math.floor(+niv); if(!(n>=1)) return '';
  const wat=n<=6?'niveau groep '+(n+2)+(n===5?' (richting 1F)':n===6?' (richting 1S)':''):n<=8?'vo-niveau (richting 2F)':'havo/vwo-niveau (richting 3F)';
  // alleen bij een gewone groep ("groep 6", "groep 6B") vergelijken met het leerjaar; een plusgroep of gemengde groep ("Plusgroep 1S groep 7-8") niet
  const m=String(groep||'').trim().match(/^groep\s*([3-8])[a-z]?$/i); let rel='';
  if(m){ const v=n-(+m[1]-2); rel=v>=1?'boven het leerjaar':v<=-1?'onder het leerjaar':'op het leerjaar'; }
  return 'Oefent op '+wat+(rel?' · '+rel:'');
}
function laatst(t) { if (!t) return 'nog niet'; const n = dagenGeleden(t); return n <= 0 ? 'vandaag' : n === 1 ? 'gisteren' : n + ' dagen geleden' }
function leerlingDetail(l) {
  return `<section class="kaart mt"><div class="rij"><h2 class="ruimte">${esc(l.groep)} · nummer ${l.nr}</h2><button class="knop zacht" type="button" data-actie="leerling" data-waarde="${l.nr}">Sluiten</button></div>
    <div class="raster2"><div>${verloopLijn(l.verloop, KW.data.groepen.find(g => g.naam === l.groep).verwacht, KW.data.maanden, 'Nummer ' + l.nr)}
      <div class="legenda"><span><i class="lijn"></i>Nummer ${l.nr}</span><span><i class="ref"></i>Verwacht voor leerjaar</span></div></div>
    <div>${domeinBalken(l.beheersing).replace(/% beheerst/g, '% goed')}
      <p class="mt klein">Startmeting ${l.voor === null ? 'nog niet gemaakt' : l.voor + '%'} · eindmeting ${l.na === null ? 'nog niet gemaakt' : l.na + '%'} · ${l.toetsen === 1 ? '1 niveautoets' : l.toetsen + ' niveautoetsen'} gehaald · ${l.zekerFout}× zeker én fout</p>
      ${l.signalen.length ? `<p class="klein"><b>Signalen:</b> ${l.signalen.map(esc).join(' · ')}</p>` : '<p class="klein zacht">Geen signalen.</p>'}
      <p class="klein zacht">Deze voortgang blijft bij het nummer, ook na een wisseling van groep of leerkracht.</p></div></div></section>`;
}

// =====================================================================================
// Denkfouten
// =====================================================================================
// ---------- kerndoelenkaart: per kerndoel en per groep hoeveel leerlingen eraan werkten (opgeteld, zonder namen) ----------
async function laadKerndoelen() {
  KW.kd = { laden: true };
  try { KW.kd = KW.code ? await vraag({ actie: 'kerndoelkaart', kwaliteitscode: KW.code }) : kwDemoKerndoelen(KW.data.groepen || []) }
  catch (e) { KW.kd = { fout: e.message } }
  if (KW.tab === 'kerndoelen') teken();
}
function kerndoelen() {
  if (!KW.kd) { laadKerndoelen(); return kdKop() + '<p class="zacht mt">Kerndoelen ophalen…</p>' }
  if (KW.kd.laden) return kdKop() + '<p class="zacht mt">Kerndoelen ophalen…</p>';
  if (KW.kd.fout) return kdKop() + `<section class="kaart"><p>De kerndoelenkaart kon niet geladen worden: ${esc(KW.kd.fout)}</p></section>`;
  const html = typeof kdKaartHtml === 'function' ? kdKaartHtml(KW.kd) : '';
  return kdKop() + (html || '<section class="kaart"><p class="leeg">Nog geen gegevens: zodra leerlingen oefenen, vult de kaart zich.</p></section>');
}
function kdKop() {
  return `<div class="paginakop"><div><h1>Kerndoelen</h1><p>Zie per kerndoel waar uw groepen staan: hoeveel leerlingen van elke groep eraan werkten. Zo ziet u snel waar de leerlingen al veel oefenden en waar nog weinig.</p></div></div>
  <p class="klein zacht">Opgeteld per groep, zonder namen. Bij minder dan 5 leerlingen laten we het getal weg. Nederlands en rekenen en wiskunde: wettelijke kerndoelen (sinds 1-8-2026). Andere vakken: conceptkerndoelen (SLO 2025), naar verwachting vanaf 2027. Dit is een beeld van het oefenen in Op Niveau. Het is geen toets en geen oordeel over de groep.</p>`;
}

function denkfouten() {
  const f = KW.data.denkfouten, max = Math.max(1, ...f.map(x => x.aantal));
  return `
  <div class="paginakop"><div><h1>Denkfouten</h1><p>Welke denkfouten komen schoolbreed het meest voor, in welke groepen, en wat helpt.</p></div></div>
  <section class="kaart">${f.map(x => `<div class="denkfout">
    <div class="rij"><h3 class="ruimte">${esc(x.naam)}</h3><span class="klein zacht">${nl(x.aantal)} keer dit schooljaar</span></div>
    <div class="balk"><i data-w="${Math.round(x.aantal / max * 100)}"></i></div>
    ${x.groepen.length ? `<p class="klein zacht">Vooral in ${x.groepen.map(esc).join(', ')}</p>` : ''}
    ${tipVan(x) ? `<p class="tiptekst"><b>Tip voor de instructie:</b> ${esc(tipVan(x))}</p>` : ''}</div>`).join('') || '<p class="leeg">Nog geen denkfouten gevonden. Die verschijnen zodra leerlingen oefenen.</p>'}</section>`;
}

// =====================================================================================
// Groei: start- en eindmeting
// =====================================================================================
function effect() {
  const d = KW.data, k = d.kpi.effect || { n: 0, d: null, voor: null, na: null };
  return `
  <div class="paginakop"><div><h1>Groei tussen start- en eindmeting</h1><p>Per groep: hoeveel beter leerlingen de eindmeting maakten dan de startmeting.</p></div></div>
  <div class="tegels">
    ${tegel('Startmeting school', pct(k.voor), 'gemiddeld goed')}
    ${tegel('Eindmeting school', pct(k.na), 'gemiddeld goed')}
    ${k.d !== null && k.n < WEINIG_PAREN ? tegel('Groeimaat (d)', '–', `pas vanaf ${WEINIG_PAREN} leerlingen met beide metingen`) : tegel('Groeimaat (d)', plus(k.d, 2), labelEffect(k.d))}
    ${tegel('Leerlingen gemeten', nl(k.n), 'met een start- én een eindmeting')}
  </div>
  <section class="kaart eerlijk"><h2>Wat dit wel en niet zegt</h2>
    <p class="klein">Dit is de groei van uw leerlingen, nog niet het bewezen effect van Op Niveau. Er is geen vergelijkingsgroep. Leerlingen groeien ook door de gewone lessen, en bij de eindmeting kennen ze de soort opgaven al. Vergelijk de groei daarom met de verwachting per leerjaar (zie Overzicht en Groepen) en met de toetsen uit uw leerlingvolgsysteem. Wilt u het effect echt weten? Laat dan een groep later starten en vergelijk de groei van beide groepen.</p></section>
  <section class="kaart">
    <h2>Start- en eindmeting per groep</h2>
    <p class="uitleg">Percentage goed op de meting van het eigen leerjaar. De lijn tussen de punten is de groei.</p>
    <div class="legenda"><span><i class="voor"></i>Startmeting</span><span><i class="na"></i>Eindmeting</span></div>
    ${halter(d.groepen)}
  </section>
  <section class="kaart"><h3>Hoe lees ik de groeimaat?</h3>
    <p class="klein">De groeimaat (Cohens d) zegt hoe groot de groei is, vergeleken met de verschillen tussen leerlingen. Vanaf 0,2 spreken we van kleine groei, vanaf 0,5 van duidelijke en vanaf 0,8 van grote groei. Bij minder dan ${MIN_GROEP} leerlingen met beide metingen tonen we geen groeimaat. Bij minder dan ${WEINIG_PAREN} leerlingen kan de groeimaat sterk schommelen: die groepen hebben een sterretje (*). Kijk dan vooral naar de leerlingen zelf.</p>
    <p class="klein zacht">De metingen zijn nog niet landelijk genormeerd. Gebruik ze om groepen en aanpakken binnen uw school te vergelijken, naast de toetsen uit uw leerlingvolgsysteem.</p></section>`;
}
function halter(groepen) {
  const lw = 90, rw = 120, pw = 760, rh = 34, top = 10, W = lw + pw + rw, H = top + groepen.length * rh + 24, sx = v => lw + v / 100 * pw;
  let s = `<svg class="graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Start- en eindmeting per groep">`;
  for (let v = 0; v <= 100; v += 25) s += `<line class="rasterlijn" x1="${sx(v)}" x2="${sx(v)}" y1="${top - 4}" y2="${H - 20}"/><text x="${sx(v)}" y="${H - 4}" text-anchor="middle">${v}%</text>`;
  groepen.forEach((g, i) => {
    const y = top + i * rh + rh / 2, e = g.effect;
    s += `<text x="0" y="${y + 4}" class="ink">${esc(g.naam)}</text>`;
    if (!e || e.n < MIN_GROEP || e.voor === null) { s += `<text x="${lw}" y="${y + 4}">nog te weinig metingen</text>`; return }
    s += `<g data-tip="<b>${esc(g.naam)}</b><br>Startmeting ${e.voor}%, eindmeting ${e.na}%<br>Groeimaat ${nl(e.d, 2)} (${e.n} leerlingen)" tabindex="0">
      <rect class="raak" x="0" y="${y - rh / 2}" width="${W}" height="${rh}"/>
      <line x1="${sx(e.voor)}" x2="${sx(e.na)}" y1="${y}" y2="${y}" class="l-voor" stroke-width="2"/>
      <circle cx="${sx(e.voor)}" cy="${y}" r="5.5" class="f-voor" stroke="#fff" stroke-width="2"/>
      <circle cx="${sx(e.na)}" cy="${y}" r="5.5" class="f-na" stroke="#fff" stroke-width="2"/>
      <text x="${lw + pw + 14}" y="${y + 4}" class="ink">d = ${nl(e.d, 2)}${e.n < WEINIG_PAREN ? ' *' : ''}</text></g>`;
  });
  return s + '</svg>';
}

// =====================================================================================
// Bestuur: alleen totalen per school
// =====================================================================================
function bestuur() {
  const b = KW.data.bestuur;
  return `
  <div class="paginakop"><div><h1>Bestuursoverzicht</h1><p>${esc(b.naam)} · alle scholen samen. Het bestuur ziet alleen totalen per school, nooit groepen of leerlingen.</p></div></div>
  <p class="privacy"><span><b>Alleen totalen.</b> Het bestuur logt in met een eigen bestuurscode en ziet per school de cijfers hieronder. Gegevens van groepen of leerlingen zijn voor het bestuur niet zichtbaar.</span></p>
  <section class="kaart mt"><div class="tabel"><table>
    <thead><tr><th>School</th><th class="getal">Leerlingen</th><th class="getal">Actief</th><th class="getal">Min. per week</th><th class="getal">Groei</th>${DOMS.map(x => `<th>${x.id === 'M' ? 'Meten' : x.naam}</th>`).join('')}<th class="getal">Groei voor/na (d)</th></tr></thead>
    <tbody>${b.scholen.map(s => `<tr><td><b>${esc(s.naam)}</b></td><td class="getal">${s.leerlingen}</td><td class="getal">${s.actief === null ? '–' : pct(s.actief / s.leerlingen * 100)}</td><td class="getal">${nl(s.minWeek)}</td><td class="getal">${plus(s.groei, 2)}</td>
      ${DOMS.map(x => `<td class="klein"><span class="mini"><i data-w="${breedte(s.beheersing[x.id])}"></i></span>${pct(s.beheersing[x.id])}</td>`).join('')}<td class="getal">${nl(s.effect, 2)}</td></tr>`).join('') || '<tr><td colspan="10" class="leeg">Nog geen scholen.</td></tr>'}</tbody>
  </table></div>
  <p class="klein zacht mt">Bij scholen met minder dan ${MIN_GROEP} leerlingen tonen we alleen het aantal, zodat niemand herkenbaar is. Beheersing per domein = percentage leerlingen dat het domein op het eigen niveau beheerst. Groei voor/na = groeimaat (d) tussen voor- en nameting, zonder vergelijkingsgroep.</p></section>`;
}

// =====================================================================================
// Downloaden
// =====================================================================================
function downloaden() {
  return `
  <div class="paginakop"><div><h1>Downloaden en afdrukken</h1><p>Om te bewaren, voor de groepsbespreking of om naast uw leerlingvolgsysteem te leggen.${KW.data.school && KW.data.school.wissen_op ? ' Volgens de afspraken worden alle gegevens van de school op ' + datum(KW.data.school.wissen_op + 'T12:00:00') + ' gewist.' : ''}</p></div></div>
  <div class="raster2">
    ${KW.data.groepen ? `<section class="kaart"><h2>Groepen</h2><p class="klein">Per groep: leerlingen, activiteit, oefentijd, niveau, groei, beheersing per domein en effect.</p>
      <button class="knop" type="button" data-actie="csvGroepen">Download groepen (CSV)</button></section>
    <section class="kaart"><h2>Leerlingen</h2><p class="klein">Per leerlingnummer: groep, niveau, groei, oefentijd, beheersing per domein en metingen. Zonder namen.</p>
      <button class="knop" type="button" data-actie="csvLeerlingen">Download leerlingen (CSV)</button></section>` : ''}
    ${KW.data.bestuur ? `<section class="kaart"><h2>Bestuur</h2><p class="klein">Alleen totalen per school.</p>
      <button class="knop" type="button" data-actie="csvBestuur">Download bestuursoverzicht (CSV)</button></section>` : ''}
    <section class="kaart"><h2>Afdrukken</h2><p class="klein">Druk het onderdeel af dat u open had, bijvoorbeeld voor het schoolplan of het gesprek met de inspectie. Kies eerst het onderdeel, dan afdrukken.</p>
      <button class="knop zacht" type="button" data-actie="print">Afdrukken of opslaan als pdf</button></section>
  </div>
  ${KW.data.rol === 'kwaliteit' && !KW.data.demo ? `<section class="kaart mt geenprint" id="codeKaart"><h2>Kwaliteitscode vervangen</h2>
    <p class="klein">Denkt u dat iemand anders uw kwaliteitscode kent? Maak dan zelf een nieuwe. De oude werkt daarna direct niet meer, ook niet voor collega's. Geef de nieuwe code alleen aan wie het dashboard mag zien.</p>
    <button class="knop zacht" type="button" data-actie="codeVervang">Nieuwe kwaliteitscode maken</button></section>` : ''}`;
}
async function codeVervangen() {
  if (!confirm('Weet u het zeker? De oude kwaliteitscode werkt daarna niet meer, ook niet voor collega\'s.')) return;
  try {
    const j = await vraag({ actie: 'kwaliteitscode_vervangen', kwaliteitscode: KW.code, bevestig: 'VERVANG' });
    KW.code = j.kwaliteitscode; try { sessionStorage.setItem(CODE_KEY, KW.code) } catch (e) {}
    $('#codeKaart').classList.remove('geenprint');
    $('#codeKaart').innerHTML = `<h2>Uw nieuwe kwaliteitscode</h2><p class="nieuwecode"><b>${esc(j.kwaliteitscode)}</b></p>
      <p class="klein">Schrijf hem nu op of druk deze pagina af: we laten hem maar één keer zien. Op Niveau bewaart alleen een versleutelde vingerafdruk.</p>`;
  } catch (e) { $('#codeKaart').insertAdjacentHTML('beforeend', `<p class="fouttekst klein">${esc(e.message)}</p>`) }
}
function downloadCsv(soort) {
  const d = KW.data, dn = DOMS.map(x => x.naam + ' %');
  let r;
  if (soort === 'groepen') r = [['Groep', 'Leerlingen', 'Actief', 'Min. per week', 'Gem. niveau', 'Verwacht niveau', 'Groei (niveaus)'].concat(dn, ['Startmeting %', 'Eindmeting %', 'Groeimaat d (geen vergelijkingsgroep)'])]
    .concat(d.groepen.map(g => [g.naam, g.n, g.actief, g.minWeek, g.niveau, g.verwacht, g.groei].concat(DOMS.map(x => g.beheersing[x.id]), g.effect ? [g.effect.voor, g.effect.na, g.effect.d] : ['', '', ''])));
  else if (soort === 'leerlingen') r = [['Groep', 'Nummer', 'Niveau start', 'Niveau nu', 'Groei', 'Min. per week'].concat(dn, ['Startmeting %', 'Eindmeting %', 'Signalen'])]
    .concat(d.leerlingen.map(l => [l.groep, l.nr, l.niveauStart, l.niveau, l.groei, l.minWeek].concat(DOMS.map(x => l.beheersing[x.id]), [l.voor, l.na ?? '', l.signalen.join('; ')])));
  else r = [['School', 'Leerlingen', 'Actief', 'Min. per week', 'Groei'].concat(dn, ['Groeimaat d (geen vergelijkingsgroep)'])]
    .concat(d.bestuur.scholen.map(s => [s.naam, s.leerlingen, s.actief, s.minWeek, s.groei].concat(DOMS.map(x => s.beheersing[x.id]), [s.effect])));
  const csv = '﻿' + r.map(rij => rij.map(c => { const t = typeof c === 'number' ? String(c).replace('.', ',') : String(c ?? ''); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t }).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `op-niveau-${soort}-${new Date(d.peildatum || Date.now()).toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
}

// breedtes van balkjes zetten via de CSSOM (een style-attribuut mag niet van de beveiligingsregels)
new MutationObserver(() => document.querySelectorAll('i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; i.removeAttribute('data-w') }))
  .observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', start);
