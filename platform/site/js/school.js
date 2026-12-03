// Schoolportaal: klassen, leerlingen en inlogcodes, leerkrachten uitnodigen, gegevens downloaden. © 2026 Op Niveau
// Alles gaat via de serverfunctie `school`; die controleert bij elk verzoek of u schoolbeheerder van deze school bent.
'use strict';
const APPNAAM = { rekenen: 'Rekenen op Niveau', taal: 'Taal op Niveau', engels: 'Engels op Niveau', topo: 'Topo op Niveau', geschiedenis: 'Geschiedenis op Niveau',
  woordjes: 'Woordjes op Niveau', verkeer: 'Verkeer op Niveau', typen: 'Typen op Niveau', natuur: 'Natuur & Techniek op Niveau', burgerschap: 'Burgerschap op Niveau' };
const APPURL = Object.assign({ engels: 'https://engelsopniveau.nl/', topo: 'https://topoopniveau.nl/' }, C.apps || {});
const GROEPEN = ['groep 3', 'groep 4', 'groep 5', 'groep 6', 'groep 7', 'groep 8']
  .concat(['vmbo-bb', 'vmbo-kb', 'mavo', 'havo', 'vwo'].flatMap(t => [1, 2, 3, 4, 5, 6].filter(n => n <= ({ havo: 5, vwo: 6 }[t] || 4)).map(n => `klas ${n} ${t}`)));
let IK = null, SCHOOL = null, INFO = null, KLAS = null;

const school = (actie, body = {}) => functie('school?app=' + encodeURIComponent((SCHOOL && SCHOOL.apps[0]) || 'rekenen'), Object.assign({ actie, school: SCHOOL && SCHOOL.id }, body));

async function stap() {
  const { data } = await sb.auth.getSession();
  ['#inlog', '#geenSchool', '#docent', '#beheer'].forEach(s => toon(s, false)); toon('#uitlog', !!data.session);
  if (!data.session) return toon('#inlog');
  try { IK = await functie('school?app=rekenen', { actie: 'ik' }); } catch (e) { return melding(e.message, true); }
  const beheer = IK.scholen.filter(s => s.rol === 'beheerder');
  if (!IK.scholen.length) return toon('#geenSchool');
  if (!beheer.length) {
    const s = IK.scholen[0]; $('#docSchool').textContent = s.naam;
    $('#docApps').innerHTML = s.apps.map(a => APPURL[a] ? `<a class="knop klein" href="${esc(APPURL[a])}#docentLogin" rel="noopener">${esc(APPNAAM[a] || a)}</a>` : '').join('');
    return toon('#docent');
  }
  $('#kiesSchool').innerHTML = beheer.map(s => `<option value="${esc(s.id)}">${esc(s.naam)}</option>`).join('');
  toon('#kiesSchool', beheer.length > 1);
  SCHOOL = beheer.find(s => SCHOOL && s.id === SCHOOL.id) || beheer[0];
  toon('#beheer'); await laad();
}
async function laad() {
  INFO = await school('school', KLAS ? { klas: KLAS } : {});
  const s = INFO.school;
  $('#schoolNaam').textContent = s.naam;
  $('#schoolInfo').textContent = 'Apps: ' + (s.apps.map(a => APPNAAM[a] || a).join(', ') || 'geen') + (s.eind ? ' · licentie tot en met ' + datum(s.eind) : '');
  $('#wisInfo').textContent = s.wissen_op ? 'Volgens de afspraak worden alle gegevens van de school op ' + datum(s.wissen_op) + ' gewist.' : 'Wilt u de gegevens laten wissen? Neem contact op met Op Niveau; we wissen alles en bevestigen dat schriftelijk.';
  $('#klassen').innerHTML = '<tr><th>Klas</th><th>Leerjaar</th><th>Leerlingen</th><th></th></tr>' + (INFO.klassen.map(k =>
    `<tr><td><b>${esc(k.naam)}</b></td><td>${esc(k.groep)}</td><td>${k.leerlingen}</td><td class="rij"><button class="knop klein zacht" data-klas="${esc(k.id)}">Leerlingen en codes</button><button class="knop klein zacht" data-dc="${esc(k.id)}">${k.docentcode ? 'Nieuwe docentcode' : 'Docentcode maken'}</button><button class="knop klein zacht" data-klaswis="${esc(k.id)}">Verwijderen</button></td></tr>`).join('') || '<tr><td colspan="4" class="zacht">Nog geen klassen.</td></tr>');
  const klasNaam = Object.fromEntries(INFO.klassen.map(k => [k.id, k.naam]));
  $('#docenten').innerHTML = '<tr><th>E-mail</th><th>Rol</th><th>Klassen</th><th></th></tr>' +
    INFO.docenten.map(d => `<tr><td>${esc(d.email)}</td><td>${d.rol === 'beheerder' ? 'schoolbeheerder' : 'leerkracht'}</td><td>${d.rol === 'beheerder' ? 'alle' : (d.klassen || []).map(k => esc(klasNaam[k] || '')).join(', ') || '–'}</td>
      <td class="rij">${d.rol === 'beheerder' ? '' : `<button class="knop klein zacht" data-docklas="${esc(d.user_id)}">Klassen wijzigen</button>`}<button class="knop klein zacht" data-docwis="${esc(d.user_id)}">Verwijderen</button></td></tr>`).join('') +
    INFO.uitnodigingen.map(u => `<tr><td>${esc(u.email)}</td><td class="zacht">uitgenodigd (${u.rol === 'beheerder' ? 'schoolbeheerder' : 'leerkracht'})</td><td>${(u.klassen || []).map(k => esc(klasNaam[k] || '')).join(', ') || '–'}</td><td><button class="knop klein zacht" data-uitwis="${esc(u.email)}">Intrekken</button></td></tr>`).join('');
  $('#dKlassen').innerHTML = INFO.klassen.map(k => `<label class="vink"><input type="checkbox" name="dKlas" value="${esc(k.id)}"> ${esc(k.naam)}</label>`).join('') || '<span class="zacht klein">Maak eerst een klas.</span>';
  toon('#klasKaart', !!KLAS);
  if (KLAS) {
    const k = INFO.klassen.find(x => x.id === KLAS);
    if (!k) { KLAS = null; return laad(); }
    $('#klasKop').textContent = k.naam + ' (' + k.groep + ')';
    $('#leerlingen').innerHTML = '<tr><th>Nr</th><th>Laatst gezien</th><th>Apparaten</th><th></th></tr>' + (INFO.leerlingen || []).map(l =>
      `<tr><td>${l.nummer}</td><td>${l.gezien ? datum(l.gezien) : '–'}</td><td>${l.apparaten}</td>
       <td class="rij"><button class="knop klein zacht" data-code="${esc(l.id)}">Nieuwe code</button><select data-naar="${esc(l.id)}" aria-label="Naar andere klas"><option value="">Naar klas…</option>${INFO.klassen.filter(x => x.id !== KLAS).map(x => `<option value="${esc(x.id)}">${esc(x.naam)}</option>`).join('')}</select><button class="knop klein zacht" data-lwis="${esc(l.id)}">Verwijderen</button></td></tr>`).join('');
  }
}
// kaartjes om te printen en uit te knippen: alleen nummer, klas en code (namen schrijft de leerkracht er zelf op)
function toonKaartjes(klasNaam, lijst) {
  const apps = INFO.school.apps.map(a => APPURL[a] ? (APPNAAM[a] || a) + ': ' + APPURL[a].replace(/^https:\/\//, '').replace(/\/$/, '') : '').filter(Boolean);
  $('#kaartjes').innerHTML = `<div class="rij geenprint mt"><p class="ruimte"><b>Schrijf deze codes nu op of print ze.</b> Daarna zijn ze niet meer te zien (op de server staat alleen een versleutelde versie). Kwijt? Maak een nieuwe code.</p><button class="knop klein" id="print" type="button">Printen</button></div>
    <div class="kaartjes">${lijst.map(l => `<div class="codekaart"><div class="klein zacht">${esc(INFO.school.naam)} · ${esc(klasNaam)}</div><div><b>Nr ${l.nummer}</b> · naam: ______________</div><div class="inlogcode">${esc(l.code)}</div><div class="klein">${apps.map(esc).join('<br>')}</div><div class="klein zacht">Kies Inloggen › Ik heb een inlogcode</div></div>`).join('')}</div>`;
  toon('#kaartjes'); $('#print').onclick = () => window.print();
}
// docentcode om te printen: de leerkracht logt hiermee in de app in (Docent), zonder e-mailadres
function toonDocentcode(klasNaam, code) {
  const apps = INFO.school.apps.map(a => APPURL[a] ? (APPNAAM[a] || a) + ': ' + APPURL[a].replace(/^https:\/\//, '').replace(/\/$/, '') : '').filter(Boolean);
  $('#kaartjes').innerHTML = `<div class="rij geenprint mt"><p class="ruimte"><b>Schrijf deze docentcode nu op of print hem.</b> Daarna is hij niet meer te zien. Kwijt? Maak een nieuwe.</p><button class="knop klein" id="print" type="button">Printen</button></div>
    <div class="kaartjes"><div class="codekaart"><div class="klein zacht">${esc(INFO.school.naam)} · ${esc(klasNaam)}</div><div><b>Docentcode</b></div><div class="inlogcode">${esc(code)}</div><div class="klein">${apps.map(esc).join('<br>')}</div><div class="klein zacht">Kies Docent › Inloggen met docentcode</div></div></div>`;
  toon('#klasKaart'); toon('#kaartjes'); $('#print').onclick = () => window.print();
  $('#klasKaart').scrollIntoView({ behavior: 'smooth' });
}

(async function () {
  if (!LIVE) return toon('#nietLive');
  inlogFormulier(stap);
  $('#uitlog').onclick = async () => { await sb.auth.signOut(); location.reload(); };
  $('#kGroep').innerHTML = '<option value="">Leerjaar…</option>' + GROEPEN.map(g => `<option>${g}</option>`).join('');
  $('#kiesSchool').onchange = e => { SCHOOL = IK.scholen.find(s => s.id === e.target.value); KLAS = null; laad(); };
  $('#klasSluit').onclick = () => { KLAS = null; toon('#kaartjes', false); laad(); };
  const doe = async (f, ok) => { try { await f(); if (ok) melding(ok); await laad(); } catch (e) { melding(e.message, true, 8000); } };
  $('#fKlas').addEventListener('submit', e => { e.preventDefault(); doe(() => school('klas_maken', { naam: $('#kNaam').value, groep: $('#kGroep').value }), 'Klas toegevoegd.').then(() => { $('#kNaam').value = ''; }); });
  $('#fLeerlingen').addEventListener('submit', async e => {
    e.preventDefault();
    try { const r = await school('leerlingen_maken', { klas: KLAS, aantal: +$('#lAantal').value }); await laad(); toonKaartjes(r.klas.naam, r.leerlingen); }
    catch (x) { melding(x.message, true, 8000); }
  });
  $('#fDocent').addEventListener('submit', e => {
    e.preventDefault();
    const klassen = [...document.querySelectorAll('input[name=dKlas]:checked')].map(x => x.value);
    doe(() => school('docent_uitnodigen', { email: $('#dEmail').value, rol: $('#dRol').value, klassen }), 'Uitnodiging klaargezet. De leerkracht logt in met dit e-mailadres in de app (Docent) of op deze pagina.').then(() => { $('#dEmail').value = ''; });
  });
  $('#export').onclick = async () => {
    try { const r = await school('export'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r.export, null, 1)], { type: 'application/json' }));
      a.download = 'op-niveau-' + INFO.school.naam.replace(/[^\w-]+/g, '-') + '.json'; document.body.appendChild(a); a.click(); a.remove(); }
    catch (e) { melding(e.message, true); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.klas) { KLAS = d.klas; toon('#kaartjes', false); laad().then(() => $('#klasKaart').scrollIntoView({ behavior: 'smooth' })); }
    else if (d.klaswis) { const k = INFO.klassen.find(x => x.id === d.klaswis); const t = prompt(`Alle leerlingen van ${k.naam} en hun voortgang worden gewist. Typ de naam van de klas om te bevestigen:`); if (t !== null) doe(() => school('klas_verwijderen', { klas: k.id, bevestig: t }), 'Klas verwijderd.'); }
    else if (d.code) { if (confirm('Nieuwe inlogcode maken? De oude code werkt dan niet meer en de leerling wordt op alle apparaten uitgelogd. De voortgang blijft.')) school('leerling_nieuwe_code', { id: d.code }).then(r => toonKaartjes(INFO.klassen.find(x => x.id === KLAS).naam, [r]), x => melding(x.message, true)); }
    else if (d.dc) {
      const k = INFO.klassen.find(x => x.id === d.dc);
      if (k.docentcode && !confirm('Nieuwe docentcode maken voor ' + k.naam + '? De oude code werkt dan niet meer.')) return;
      school('klas_docentcode', { klas: k.id }).then(async r => { KLAS = k.id; await laad(); toonDocentcode(r.klas.naam, r.code); }, x => melding(x.message, true));
    }
    else if (d.lwis) { if (confirm('Deze leerling en de voortgang definitief wissen?')) doe(() => school('leerling_verwijderen', { id: d.lwis }), 'Leerling gewist.'); }
    else if (d.docwis) { if (confirm('Deze leerkracht van de school halen?')) doe(() => school('docent_verwijderen', { user: d.docwis }), 'Leerkracht verwijderd.'); }
    else if (d.uitwis) doe(() => school('docent_verwijderen', { email: d.uitwis }), 'Uitnodiging ingetrokken.');
    else if (d.docklas) {
      const klassen = [...document.querySelectorAll('input[name=dKlas]:checked')].map(x => x.value);
      if (!klassen.length) return melding('Vink hieronder bij "Klassen voor deze leerkracht" eerst de klassen aan.', true);
      doe(() => school('docent_klassen', { user: d.docklas, klassen }), 'Klassen bijgewerkt.');
    }
  });
  document.addEventListener('change', e => {
    const d = e.target.dataset;
    if (d.naar && e.target.value) doe(() => school('leerling_wijzigen', { id: d.naar, klas: e.target.value }), 'Leerling verplaatst.');
  });
  stap();
})();
