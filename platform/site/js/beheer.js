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
  toon('#dash'); if (await overzicht() === false) return; await scholen();
}
// scholen (functie school; de server eist ook hier tweestapsverificatie)
const SAPPS = ['rekenen', 'taal', 'engels', 'topo', 'geschiedenis', 'woordjes', 'verkeer', 'typen', 'natuur', 'burgerschap'];
async function scholen() {
  let r; try { r = await functie('school?app=rekenen', { actie: 'scholen' }); } catch (e) { return melding('Scholen: ' + e.message, true); }
  $('#scholen').innerHTML = '<tr><th>School</th><th>Apps</th><th>Licentie tot</th><th>Wissen op</th><th>Klassen</th><th>Leerlingen</th><th>Leerkrachten</th></tr>' +
    (r.scholen.map(s => `<tr><td>${esc(s.naam)}</td><td>${esc(s.apps.join(', '))}</td><td>${datum(s.eind)}</td><td>${datum(s.wissen_op)}</td><td>${s.klassen}</td><td>${s.leerlingen}</td><td>${s.leerkrachten}</td></tr>`).join('') || '<tr><td colspan="7" class="zacht">Nog geen scholen.</td></tr>');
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
async function codesVoorOuder(e) {
  e.preventDefault();
  if (!confirm('Nieuwe codes maken voor ' + $('#cKlant').value.trim() + '? De oude codes werken dan niet meer.')) return;
  try { const j = await functie('ouder', { actie: 'beheer_codes', mollie_klant: $('#cKlant').value.trim() });
    $('#cUit').textContent = 'Accountcode: ' + j.accountcode + '  ·  Reservecode: ' + j.reservecode; toon('#cUit'); }
  catch (err) { melding(err.message, true); }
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
  inlogFormulier(stap);
  $('#uitlog').onclick = uitloggen;
  $('#sApps').innerHTML = SAPPS.map(a => `<label class="vink"><input type="checkbox" name="sApp" value="${a}"> ${a}</label>`).join('');
  $('#fSchool').addEventListener('submit', async e => {
    e.preventDefault();
    try { await functie('school?app=rekenen', { actie: 'school_maken', naam: $('#sNaam').value, email: $('#sEmail').value, eind: $('#sEind').value || null, wissen_op: $('#sWis').value || null,
        apps: [...document.querySelectorAll('input[name=sApp]:checked')].map(x => x.value) });
      melding('School aangemaakt. Stuur de schoolbeheerder de link naar het schoolportaal.'); e.target.reset(); scholen(); }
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
