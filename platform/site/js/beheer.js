// Beheerscherm (alleen voor beheerders, altijd met tweestapsverificatie). © 2026 Op Niveau
'use strict';
let factor = null;
async function stap() {
  const { data } = await sb.auth.getSession();
  ['#inlog', '#mfa', '#dash'].forEach(s => toon(s, false)); toon('#uitlog', !!data.session);
  if (!data.session) return toon('#inlog');
  const aal = (await sb.auth.mfa.getAuthenticatorAssuranceLevel()).data;
  if (aal.currentLevel !== 'aal2') {
    const f = (await sb.auth.mfa.listFactors()).data;
    const bestaand = (f.totp || []).find(x => x.status === 'verified');
    if (bestaand) { factor = bestaand.id; toon('#mfaNieuw', false); }
    else {
      for (const oud of (f.all || []).filter(x => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: oud.id });
      const n = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Beheer ' + new Date().toISOString().slice(0, 10) });
      if (n.error) return melding(n.error.message, true);
      factor = n.data.id; $('#mfaQr').src = n.data.totp.qr_code; $('#mfaGeheim').textContent = n.data.totp.secret; toon('#mfaNieuw');
    }
    return toon('#mfa');
  }
  toon('#dash'); if (await overzicht() === false) return; await scholen(); democodes(); maandcodes(); statistiek(); meldGetypt(); paboTellingen(); paboGroepen();
}
// scholen (functie school; de server eist ook hier tweestapsverificatie)
const SAPPS = ['rekenen', 'taal', 'engels', 'topo', 'geschiedenis', 'woordjes', 'verkeer', 'typen', 'natuur', 'burgerschap', 'digitaal'];
async function scholen() {
  let r; try { r = await functie('school?app=rekenen', { actie: 'scholen' }); } catch (e) { return melding('Scholen: ' + e.message, true); }
  $('#scholen').innerHTML = '<tr><th>School</th><th>Letters</th><th>Bestuur</th><th>Apps</th><th>Licentie tot</th><th>Wissen op</th><th>Groepen</th><th>Leerlingen</th></tr>' +
    (r.scholen.map(s => `<tr><td>${esc(s.naam)}</td><td>${esc(s.prefix || '–')}</td><td>${esc(s.bestuur || '–')}</td><td>${esc(s.apps.join(', '))}</td><td>${datum(s.eind)}</td><td>${datum(s.wissen_op)}</td><td>${s.klassen}</td><td>${s.leerlingen}</td></tr>`).join('') || '<tr><td colspan="8" class="zacht">Nog geen scholen.</td></tr>');
  const opties = r.scholen.map(s => `<option value="${esc(s.id)}">${esc(s.naam)}${s.prefix ? ' (' + esc(s.prefix) + ')' : ''}</option>`).join('');
  $('#iSchool').innerHTML = $('#kSchool').innerHTML = opties || '<option value="">Eerst een school aanmaken</option>';
  SCHOLEN = r.scholen;
  await besturenLaden();
}
let SCHOLEN = [];
async function besturenLaden() {
  let r; try { r = await functie('school?app=rekenen', { actie: 'besturen' }); } catch (e) { return melding('Besturen: ' + e.message, true); }
  $('#besturen').innerHTML = '<tr><th>Bestuur</th><th>Scholen</th><th>Sinds</th><th></th></tr>' +
    (r.besturen.map(b => `<tr><td>${esc(b.naam)}</td><td>${b.scholen}</td><td>${datum(b.aangemaakt)}</td><td><button class="knop zacht klein" type="button" data-bestuur="${esc(b.id)}" data-naam="${esc(b.naam)}">Nieuwe bestuurscode</button></td></tr>`).join('') || '<tr><td colspan="4" class="zacht">Nog geen besturen.</td></tr>');
  $('#sBestuur').innerHTML = '<option value="">Geen bestuur</option>' + r.besturen.map(b => `<option value="${esc(b.id)}">${esc(b.naam)}</option>`).join('');
}
// "Groep 5A" -> leerjaar "groep 5"; zonder cijfer 3-8 in de naam: fout, zodat geen groep een verkeerd leerjaar krijgt
function groepenUitTekst(tekst) {
  return tekst.split('\n').map(r => r.trim().replace(/\s+/g, ' ')).filter(Boolean).map(naam => {
    const m = naam.match(/[3-8]/);
    if (!m) throw new Error(`Bij "${naam}" staat geen groepsnummer 3 tot en met 8.`);
    return { naam, groep: 'groep ' + m[0] };
  });
}
// afdrukbare codebladen: per groep een blad voor de leerkracht (docentcode + naamlijst) en kaartjes om te knippen
function codebladen(r, adres) {
  const school = esc(r.school.naam), adr = esc(adres);
  const kwal = r.kwaliteitscode ? `<div class="kaart codeblad"><h2>${school} · Kwaliteitscode</h2>
    <p>Voor directie, intern begeleider en kwaliteitsmedewerker. Inloggen op <b>rekenenopniveau.nl/kwaliteit</b>. U ziet alle groepen, leerlingen alleen met een nummer.</p>
    <p class="inlogcode">${esc(r.kwaliteitscode)}</p><p class="klein zacht">Bewaar deze code goed. Kwijt? Op Niveau maakt een nieuwe; de oude werkt dan niet meer.</p></div>` : '';
  const groepen = (r.groepen || []).map(g => `<div class="kaart codeblad"><h2>${school} · ${esc(g.naam)} · voor de leerkracht</h2>
    <p>Uw docentcode (log in op <b>${adr}</b> via <i>Ik ben leerkracht</i>). U ziet alleen deze groep.</p>
    <p class="inlogcode">${esc(g.docentcode)}</p>
    <p class="klein">Schrijf bij elk nummer de naam van de leerling. Deze lijst blijft op school; Op Niveau krijgt geen namen.</p>
    <table class="naamlijst"><tr><th>Nr</th><th>Naam leerling</th><th>Nr</th><th>Naam leerling</th></tr>${paren(g.leerlingen).map(([a, b]) => `<tr><td>${a.nr}</td><td></td><td>${b ? b.nr : ''}</td><td></td></tr>`).join('')}</table></div>
    <div class="kaart codeblad"><h2>${school} · ${esc(g.naam)} · kaartjes</h2><div class="kaartjes">${g.leerlingen.map(l => `<div class="codekaart"><div class="klein zacht">${school} · ${esc(g.naam)}</div><div><b>Nr ${l.nr}</b></div><div class="inlogcode">${esc(l.code)}</div><div class="klein">Ga naar <b>${adr}</b> en log in met deze code.</div></div>`).join('')}</div></div>`).join('');
  return `<div class="kaart geenprint"><h2>Codes voor ${school}</h2><p><b>Druk dit nu af of bewaar het als pdf.</b> De codes zijn hierna niet meer op te vragen.</p>
    <p><button class="knop klein" type="button" id="codesPrint">Afdrukken</button> <button class="knop zacht klein" type="button" id="codesWeg">Sluiten</button></p></div>${kwal}${groepen}`;
}
function paren(l) { const h = Math.ceil(l.length / 2); return l.slice(0, h).map((a, i) => [a, l[h + i]]); }
function toonCodes(r, adres) {
  const uit = $('#codesUit'); uit.innerHTML = codebladen(r, adres); toon('#codesUit'); document.body.classList.add('afdrukcodes');
  $('#codesPrint').onclick = () => window.print();
  $('#codesWeg').onclick = () => { if (confirm('Heeft u de codes afgedrukt of bewaard? Daarna zijn ze niet meer te zien.')) { uit.innerHTML = ''; toon('#codesUit', false); document.body.classList.remove('afdrukcodes'); } };
  uit.scrollIntoView({ behavior: 'smooth' });
}
async function overzicht() {
  const { data, error } = await sb.rpc('beheer_overzicht');
  // geen beheeraccount (bv. nog ingelogd als ouder op dezelfde site): uitloggen en het inlogscherm tonen, geen lege pagina
  if (error) { await lokaalUitloggen(); await stap(); melding('Dit account heeft geen toegang tot beheer. U bent uitgelogd. Log in met uw beheeraccount.', true, 10000); return false; }
  const ps = data.per_status || {}, pp = data.per_plan || {};
  const c = [['Gezinnen', data.ouders], ['Kinderen', data.kinderen], ['In proef', ps.proef || 0], ['Betalend', (ps.actief || 0) + (ps.achterstand || 0)],
    ['Achterstand', ps.achterstand || 0], ['Opgezegd', ps.opgezegd || 0], ['Maand / jaar', (pp.maand || 0) + ' / ' + (pp.jaar || 0)], ['Rekenen / Taal / combi', ((data.per_pakket || {}).rekenen || 0) + ' / ' + ((data.per_pakket || {}).taal || 0) + ' / ' + ((data.per_pakket || {}).combi || 0)],
    ['Terugkerend per maand', euro(Number(data.mrr).toFixed(2))], ['Ontvangen 30 dagen', euro(Number(data.omzet_30d).toFixed(2))],
    ['Ontvangen totaal', euro(Number(data.omzet_totaal).toFixed(2))], ['Actief laatste 7 dagen', data.actief_7d],
    ['Rekenen / Taal', ((data.per_app || {}).rekenen || 0) + ' / ' + ((data.per_app || {}).taal || 0)]];
  $('#cijfers').innerHTML = c.map(([k, v]) => `<div class="kaart"><div class="zacht klein">${esc(k)}</div><div class="cijfer">${esc(v)}</div></div>`).join('');
  $('#ouders').innerHTML = '<tr><th>Mollie-klant</th><th>Sinds</th><th>Status</th><th>Pakket</th><th>Plan</th><th>Tot</th><th>Kinderen</th></tr>' +
    data.recent.map(o => `<tr><td>${esc(o.mollie_klant || '–')}${o.oud_account ? ' <span class="zacht klein">(nog met e-mail)</span>' : ''}</td><td>${datum(o.aangemaakt)}</td><td>${esc(o.status || '–')}</td><td>${esc(o.pakket || '–')}</td><td>${esc(o.plan || '–')}</td><td>${datum(o.betaald_tot)}</td><td>${esc(o.kinderen)}</td></tr>`).join('');
  $('#log').innerHTML = '<tr><th>Tijd</th><th>Soort</th><th>Details</th></tr>' +
    data.logboek.map(l => `<tr><td>${new Date(l.tijd).toLocaleString('nl-NL')}</td><td>${esc(l.soort)}</td><td><code>${esc(JSON.stringify(l.details))}</code></td></tr>`).join('');
}
function bestuurscode(r) {
  const uit = $('#bUit'); uit.textContent = `Bestuurscode ${r.bestuur.naam}: ${r.bestuurscode}  ·  alleen nu te zien, noteer hem direct.`; toon('#bUit');
}
async function codesVoorOuder(e) {
  e.preventDefault();
  if (!confirm('Nieuwe codes maken voor ' + $('#cKlant').value.trim() + '? De oude codes werken dan niet meer.')) return;
  try { const j = await functie('ouder', { actie: 'beheer_codes', mollie_klant: $('#cKlant').value.trim() });
    $('#cUit').textContent = 'Accountcode: ' + j.accountcode + '  ·  Reservecode: ' + j.reservecode; toon('#cUit'); }
  catch (err) { melding(err.message, true); }
}
// democodes: alleen omschrijving, einddatum en hoe vaak gekoppeld (de code zelf staat nergens)
async function democodes() {
  try { const r = await functie('ouder', { actie: 'beheer_democodes' });
    const datum = t => new Date(t).toLocaleDateString('nl-NL');
    $('#democodes').innerHTML = r.codes.length ? '<tr><th>Omschrijving</th><th>Geldig tot en met</th><th>Keer gekoppeld</th><th>Laatst geoefend</th><th>Vakken</th><th>Volgende stap</th><th></th></tr>' + r.codes.map(c =>
      `<tr><td>${esc(c.omschrijving || '–')}${c.keurder ? ' (keurder)' : ''}</td><td>${datum(c.tot)}</td><td>${c.gebruikt}</td><td>${c.laatst ? datum(c.laatst) : 'nog niet'}</td><td>${esc((c.vakken || []).join(', ') || '–')}</td><td>${esc(c.stap && !c.keurder ? c.stap.tekst : '')}</td><td><button type="button" class="knop klein zacht" data-demoweg="${esc(c.id)}">Intrekken</button></td></tr>`).join('') : ''; }
  catch (x) { /* nog niet ingelogd of geen beheer: tabel blijft leeg */ }
}
// maandcodes: een maand gratis voor veel gezinnen met één code (Sander 23-12)
function tekenMaandcodes(r) {
  const datum = t => new Date(t).toLocaleDateString('nl-NL');
  $('#maandcodes').innerHTML = r.maandcodes.length ? '<tr><th>Code</th><th>Omschrijving</th><th>Gebruikt</th><th>Dagen</th><th>In te wisselen t/m</th><th>Link</th><th></th></tr>' + r.maandcodes.map(c =>
    `<tr><td><b>${esc(c.code)}</b></td><td>${esc(c.omschrijving || '–')}</td><td>${c.gebruikt} van ${c.max}</td><td>${c.dagen}</td><td>${datum(c.tot)}</td><td class="klein">op-niveau.nl/account.html?aanmelden=1&amp;maand=${esc(c.code)}</td>
     <td><button class="knop zacht klein" type="button" data-maand="${esc(c.code)}" data-aan="${c.actief ? '0' : '1'}">${c.actief ? 'Zet uit' : 'Zet aan'}</button></td></tr>`).join('') : '';
}
async function maandcodes() {
  try { tekenMaandcodes(await functie('ouder', { actie: 'beheer_maandcodes' })); }
  catch (x) { /* nog niet ingelogd of geen beheer: tabel blijft leeg */ }
}
// bezoekers op op-niveau.nl: alleen tellers per dag, pagina en bron
const BRONNAAM = b => b === 'direct' ? 'Direct of onbekend' : b === 'site:overig' ? 'Overige sites (minder dan 3 bezoeken)' : b.startsWith('van:') ? 'Link uit ' + b.slice(4) : b.slice(5);
async function statistiek() {
  const keuze = $('#statDagen').value, vraag = keuze.startsWith('w') ? { week: +keuze.slice(1) } : { dagen: +keuze };
  try { const r = await functie('ouder', { actie: 'beheer_statistiek', ...vraag });
    const dag = t => new Date(t + 'T12:00:00Z').toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
    $('#statTotaal').textContent = r.week !== null && r.week !== undefined
      ? `${r.totaal} keer een pagina geopend van ${dag(r.van)} tot en met ${dag(r.tot)}.`
      : `${r.totaal} keer een pagina geopend in de laatste ${r.dagen} dagen.`;
    $('#statDag').innerHTML = r.perDag.length ? '<tr><th>Dag</th><th>Pagina\'s geopend</th></tr>' + r.perDag.slice().reverse().map(x => `<tr><td>${dag(x.dag)}</td><td>${x.n}</td></tr>`).join('') : '';
    $('#statBron').innerHTML = r.perBron.length ? '<tr><th>Kwam vandaan</th><th>Aantal</th></tr>' + r.perBron.map(x => `<tr><td>${esc(BRONNAAM(x.bron))}</td><td>${x.n}</td></tr>`).join('') : '';
    $('#statPad').innerHTML = r.perPad.length ? '<tr><th>Pagina</th><th>Aantal</th></tr>' + r.perPad.map(x => `<tr><td>${esc(x.pad)}</td><td>${x.n}</td></tr>`).join('') : '';
    const klik = r.perKlik || [];
    $('#statKlik').innerHTML = klik.length ? '<tr><th>Stap</th><th>Aantal</th></tr>' + klik.map(x => `<tr><td>${esc(x.pad.slice(6))}</td><td>${x.n}</td></tr>`).join('') : '<tr><td class="zacht">Nog geen stappen geteld in deze periode.</td></tr>'; }
  catch (x) { /* nog niet ingelogd of geen beheer */ }
}
// getypte antwoorden bij "Er zijn meer goede antwoorden" (alleen hier, achter tweestapsverificatie)
async function meldGetypt() {
  try { const r = await functie('ouder', { actie: 'beheer_meld_getypt' });
    $('#meldGetypt').innerHTML = r.rijen.length ? '<tr><th>Vak</th><th>Vraag</th><th>Getypt</th><th>Meldingen</th><th>Laatste</th><th>Code</th></tr>' +
      r.rijen.map(x => {
        // k-anonimiteit: een antwoord staat er pas als het minstens k keer gemeld is; de rest alleen als aantal
        const getoond = (x.getypt || []).map((g, i) => `${esc(g)} (${(x.keer || [])[i]}×)`);
        if (x.anders) getoond.push(`${x.anders} ${x.anders === 1 ? 'ander antwoord' : 'andere antwoorden'} (minder dan ${r.k || 3} keer)`);
        return `<tr><td>${esc(x.app)}</td><td>${esc(x.vraag || '')}</td><td>${getoond.join(' | ')}</td><td>${x.n}</td><td>${esc(x.laatste)}</td><td>${esc(x.vc)}</td></tr>`; }).join('') : '<tr><td>Nog geen getypte antwoorden.</td></tr>'; }
  catch (x) { /* nog niet ingelogd of geen beheer */ }
}
// Pabo op Niveau: anonieme tellingen per vraag en de ijking met echte uitslagen
const PABO_TOETS = { rwt: 'Rekentoets', ak: 'Aardrijkskunde', gs: 'Geschiedenis', nt: 'Natuur en techniek' };
async function paboTellingen() {
  try { const r = await functie('ouder', { actie: 'beheer_pabo_tellingen' });
    $('#paboTotaal').innerHTML = r.totaal.length ? '<tr><th>Toets</th><th>Vragen</th><th>Antwoorden</th></tr>' + r.totaal.map(x => `<tr><td>${PABO_TOETS[x.toets]}</td><td>${x.vragen}</td><td>${x.antwoorden}</td></tr>`).join('') : '<tr><td>Nog geen antwoorden geteld.</td></tr>';
    // ijking pas vanaf 200 uitslagen per toets, en alleen banden met minstens 10 uitslagen (zo is niemand terug te vinden)
    $('#paboIjking').innerHTML = (r.ijkingTotaal || []).length ? '<tr><th>Toets</th><th>Score proefexamens</th><th>Uitslagen</th><th>Geslaagd</th></tr>'
      + r.ijkingTotaal.map(t => t.n == null ? `<tr><td>${PABO_TOETS[t.toets]}</td><td colspan="3">nog minder dan 200 uitslagen</td></tr>`
        : r.ijking.filter(x => x.toets === t.toets).map(x => `<tr><td>${PABO_TOETS[x.toets]}</td><td>${x.band}%</td><td>${x.n}</td><td>${Math.round(100 * x.geslaagd / x.n)}%</td></tr>`).join('')).join('') : '';
    $('#paboVragen').innerHTML = r.vragen.length ? '<tr><th>Toets</th><th>Vraag</th><th>Goed</th><th>Fout</th><th>% goed</th></tr>' + r.vragen.map(x => `<tr><td>${PABO_TOETS[x.toets]}</td><td>${esc(x.vraag)}</td><td>${x.goed}</td><td>${x.fout}</td><td>${x.pct}%</td></tr>`).join('') : ''; }
  catch (x) { /* nog niet ingelogd of geen beheer */ }
}
function paboGroepenTabel(r) {
  $('#paboGroepen').innerHTML = r.groepen.length ? '<tr><th>Opleiding</th><th>Groep</th><th>Studenten</th><th>Sinds</th><th></th></tr>' + r.groepen.map(g => `<tr><td>${esc(g.opleiding)}</td><td>${esc(g.groep)}</td><td>${g.studenten}</td><td>${esc(g.aangemaakt)}</td><td><button class="knop klein" type="button" data-pg="${g.id}" data-aan="${g.actief ? '0' : '1'}">${g.actief ? 'Uitzetten (wist alle standen)' : 'Weer aanzetten'}</button></td></tr>`).join('') : '<tr><td>Nog geen groepen.</td></tr>';
}
async function paboGroepen() {
  try { paboGroepenTabel(await functie('ouder', { actie: 'beheer_pabo_groepen' })); } catch (x) { /* nog niet ingelogd of geen beheer */ }
}
(async function () {
  if (!LIVE) return toon('#nietLive');
  $('#fCodes').addEventListener('submit', codesVoorOuder);
  // Safari laat een leeg datumveld grijs met de datum van vandaag zien: daarom een duidelijk vinkje voor geen einddatum
  $('#vGeenEind').addEventListener('change', e => { $('#vTot').disabled = e.target.checked; $('#vTotLabel').classList.toggle('verborgen', e.target.checked); });
  $('#fVrij').addEventListener('submit', async e => {
    e.preventDefault();
    const geenEind = $('#vGeenEind').checked;
    if (!geenEind && !$('#vTot').value) return melding('Kies een datum, of vink "Geen einddatum" aan.', true, 8000);
    try { const r = await functie('ouder', { actie: 'beheer_vrij_account', tot: geenEind ? null : $('#vTot').value });
      const uit = $('#vUit'); uit.textContent = 'Accountcode: ' + r.accountcode + '  ·  reservecode: ' + r.reservecode + '  ·  geldig tot: ' + (new Date(r.tot).getUTCFullYear() >= 2099 ? 'geen einddatum' : new Date(r.tot).toLocaleDateString('nl-NL')); uit.classList.remove('verborgen'); }
    catch (x) { melding(x.message, true, 8000); }
  });
  // testvakken: nog niet gelanceerde vakken alvast open voor kinderen in één account (Sander 28-12). De accountcode wordt niet bewaard.
  const testTonen = r => {
    $('#tKinderen').innerHTML = r.kinderen.map(k => `<label class="vink"><input type="checkbox" name="tKind" value="${esc(k.id)}"${k.aan ? ' checked' : ''}> ${esc(k.bijnaam)} <span class="zacht klein">${esc(k.groep || '')}</span></label>`).join('');
    $('#fTestKind').classList.toggle('verborgen', !r.kinderen.length);
  };
  $('#fTest').addEventListener('submit', async e => {
    e.preventDefault(); $('#tUit').textContent = ''; $('#fTestKind').classList.add('verborgen');
    try { const r = await functie('ouder', { actie: 'beheer_testvakken', accountcode: $('#tCode').value }); testTonen(r); if (!r.kinderen.length) $('#tUit').textContent = 'Er staan nog geen kinderen in dit account.'; }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fTestKind').addEventListener('submit', async e => {
    e.preventDefault();
    try { const r = await functie('ouder', { actie: 'beheer_testvakken', accountcode: $('#tCode').value, kinderen: [...document.querySelectorAll('[name=tKind]:checked')].map(x => x.value) }); testTonen(r);
      const n = r.kinderen.filter(k => k.aan).length;
      $('#tUit').textContent = n ? `Bewaard. De testvakken staan open voor ${n} ${n === 1 ? 'kind' : 'kinderen'}. Ze komen vanzelf op het startscherm, meestal binnen 10 minuten.` : 'Bewaard. De testvakken staan voor niemand meer open.'; }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fStat').addEventListener('submit', e => { e.preventDefault(); statistiek(); });
  $('#fPaboGroep').addEventListener('submit', async e => {
    e.preventDefault();
    try { const r = await functie('ouder', { actie: 'beheer_pabo_groep', opleiding: $('#pgOpleiding').value.trim(), naam: $('#pgNaam').value.trim() });
      const uit = $('#pgUit'); uit.textContent = 'Groepscode (studenten): ' + r.nieuw.groepscode + '  ·  docentcode (overzicht): ' + r.nieuw.docentcode + '  ·  schrijf ze nu op, ze zijn maar één keer te zien'; uit.classList.remove('verborgen');
      e.target.reset(); paboGroepenTabel(r); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#paboGroepen').addEventListener('click', async e => {
    const b = e.target.closest('[data-pg]'); if (!b) return;
    try { paboGroepenTabel(await functie('ouder', { actie: 'beheer_pabo_groep', id: +b.dataset.pg, actief: b.dataset.aan === '1' })); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fDemo').addEventListener('submit', async e => {
    e.preventDefault();
    try { const r = await functie('ouder', { actie: 'beheer_democode', omschrijving: $('#dOmschrijving').value.trim(), soort: $('#dSoort').value });
      const uit = $('#dUit'); uit.textContent = 'Democode: ' + r.democode + '  ·  geldig tot en met ' + new Date(r.tot).toLocaleDateString('nl-NL'); uit.classList.remove('verborgen');
      e.target.reset(); democodes(); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#democodes').addEventListener('click', async e => {
    const b = e.target.closest('[data-demoweg]'); if (!b) return;
    if (!confirm('Deze democode intrekken? Hij werkt dan nergens meer en alles erachter wordt gewist.')) return;
    try { await functie('ouder', { actie: 'beheer_democode_intrekken', id: b.dataset.demoweg }); democodes(); melding('De democode is ingetrokken.'); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fMaand').addEventListener('submit', async e => {
    e.preventDefault();
    try { tekenMaandcodes(await functie('ouder', { actie: 'beheer_maandcode', code: $('#mCode').value, omschrijving: $('#mOmschrijving').value.trim(), max: +$('#mMax').value, dagen: +$('#mDagen').value, tot: $('#mTot').value }));
      e.target.reset(); melding('Maandcode gemaakt.'); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#maandcodes').addEventListener('click', async e => {
    const b = e.target.closest('button[data-maand]'); if (!b) return;
    try { tekenMaandcodes(await functie('ouder', { actie: 'beheer_maandcode', code: b.dataset.maand, actief: b.dataset.aan === '1' })); }
    catch (x) { melding(x.message, true, 8000); }
  });
  inlogFormulier(stap);
  $('#uitlog').onclick = uitloggen;
  $('#sApps').innerHTML = SAPPS.map(a => `<label class="vink"><input type="checkbox" name="sApp" value="${a}"> ${a}</label>`).join('');
  $('#fSchool').addEventListener('submit', async e => {
    e.preventDefault();
    try { await functie('school?app=rekenen', { actie: 'school_maken', naam: $('#sNaam').value, email: $('#sEmail').value.trim() || null, eind: $('#sEind').value || null, wissen_op: $('#sWis').value || null,
        prefix: $('#sPrefix').value.trim().toUpperCase() || null, bestuur: $('#sBestuur').value || null,
        apps: [...document.querySelectorAll('input[name=sApp]:checked')].map(x => x.value) });
      melding('School aangemaakt. Richt de school hieronder in met codes.'); e.target.reset(); scholen(); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fInricht').addEventListener('submit', async e => {
    e.preventDefault();
    let klassen; try { klassen = groepenUitTekst($('#iGroepen').value); } catch (x) { return melding(x.message, true, 8000); }
    const school = SCHOLEN.find(s => s.id === $('#iSchool').value);
    if (!school) return melding('Kies een school.', true);
    const aantal = Number($('#iAantal').value);
    if (!confirm(`${school.naam}: ${klassen.length} groepen met elk ${aantal} kaartjes maken? Bestaande docentcodes en de kwaliteitscode worden vervangen.`)) return;
    try { const r = await functie('school?app=rekenen', { actie: 'school_inrichten', school: school.id, klassen, leerlingen: aantal });
      toonCodes(r, $('#iAdres').value.trim() || 'rekenenopniveau.nl'); scholen(); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fKwal').addEventListener('submit', async e => {
    e.preventDefault();
    const school = SCHOLEN.find(s => s.id === $('#kSchool').value);
    if (!school || !confirm(`Nieuwe kwaliteitscode voor ${school.naam}? De oude werkt dan niet meer.`)) return;
    try { const r = await functie('school?app=rekenen', { actie: 'codes_vernieuwen', school: school.id });
      toonCodes({ school, kwaliteitscode: r.kwaliteitscode, groepen: [] }, ''); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fBestuur').addEventListener('submit', async e => {
    e.preventDefault();
    try { const r = await functie('school?app=rekenen', { actie: 'bestuur_maken', naam: $('#bNaam').value });
      bestuurscode(r); e.target.reset(); besturenLaden(); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#besturen').addEventListener('click', async e => {
    const b = e.target.closest('button[data-bestuur]'); if (!b) return;
    if (!confirm(`Nieuwe bestuurscode voor ${b.dataset.naam}? De oude werkt dan niet meer.`)) return;
    try { bestuurscode(await functie('school?app=rekenen', { actie: 'bestuur_maken', bestuur: b.dataset.bestuur })); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fMfa').addEventListener('submit', async e => {
    e.preventDefault();
    const r = await sb.auth.mfa.challengeAndVerify({ factorId: factor, code: $('#mfaCode').value.replace(/\D/g, '') });
    if (r.error) return melding('Code klopt niet.', true);
    $('#mfaCode').value = ''; stap();
  });
  stap();
})();
