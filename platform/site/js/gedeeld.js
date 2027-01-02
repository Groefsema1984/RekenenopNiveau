// Gedeelde hulpjes voor het ouderportaal en het beheerscherm. © 2026 Op Niveau
'use strict';
// Codevelden (data-code="aantal groepen van 4"): hoofdletters vanzelf, het streepje komt vanzelf, plakken van een hele code werkt ook.
document.addEventListener('input', e => {
  const el = e.target, n = el && el.dataset ? +el.dataset.code : 0; if (!n) return;
  const max = n * 4, schoon = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let ruw = el.value;
  // geplakt met tekst eromheen (bijvoorbeeld "Accountcode: ABCD-EFGH-…")? Pak dan alleen de code.
  if (schoon(ruw).length > max) { const m = ruw.toUpperCase().match(new RegExp('[A-Z0-9]{4}(?:[-\\s]?[A-Z0-9]{4}){' + (n - 1) + '}')); if (m) ruw = m[0]; }
  const pos = el.selectionStart == null ? ruw.length : el.selectionStart, aanEind = pos >= el.value.length;
  const s = schoon(ruw).slice(0, max), voor = Math.min(schoon(el.value.slice(0, pos)).length, s.length);
  let v = (s.match(/.{1,4}/g) || []).join('-');
  if (s.length && s.length % 4 === 0 && s.length < max && !String(e.inputType || '').startsWith('delete')) v += '-';
  if (v === el.value) return;
  el.value = v;
  const p = aanEind ? v.length : voor + Math.floor(Math.max(voor - 1, 0) / 4);
  try { el.setSelectionRange(p, p); } catch (_) {}
});
const $ = (s, el = document) => el.querySelector(s);
const C = window.OPNIVEAU || {};
const LIVE = !!(C.supabaseUrl && C.supabaseAnonKey);
const sb = LIVE ? window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'opniveau-ouder' },
}) : null;

function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
// zonder internet geeft de browser een Engelse melding ("Failed to fetch", "Load failed"): zeg het in het Nederlands
const GEEN_NET = 'Geen verbinding met internet. Controleer de verbinding en probeer het opnieuw.';
function melding(t, fout = false, ms = 5000) {
  const d = document.createElement('div'); d.className = 'melding' + (fout ? ' fout' : ''); d.setAttribute('role', fout ? 'alert' : 'status');
  d.textContent = /failed to fetch|load failed|networkerror/i.test(String(t)) ? GEEN_NET : t; document.body.appendChild(d); setTimeout(() => d.remove(), ms);
}
function toon(el, aan = true) { (typeof el === 'string' ? $(el) : el).classList.toggle('verborgen', !aan); }
const datum = d => d ? new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : '–';
const euro = v => '€' + Number(v).toFixed(2).replace('.', ',').replace(/,00$/, '');

// Uitloggen dat nooit blijft hangen. supabase-js kan bij een sessie die de server al heeft afgesloten
// blijven wachten (signOut komt dan niet terug). Daarom wachten we hooguit 3 seconden en wissen we daarna zelf de opgeslagen sessie.
async function lokaalUitloggen(overal = false) {
  try { await Promise.race([sb.auth.signOut(overal ? undefined : { scope: 'local' }), new Promise(r => setTimeout(r, 3000))]); } catch (_) { /* toch doorgaan */ }
  try { Object.keys(localStorage).filter(k => k.startsWith('opniveau-ouder')).forEach(k => localStorage.removeItem(k)); } catch (_) { /* geen opslag */ }
}
async function uitloggen() { await lokaalUitloggen(true); location.reload(); }

async function haal(url, opties) { try { return await fetch(url, opties); } catch (e) { throw new Error(GEEN_NET); } }
// serverfunctie aanroepen met het inlogtoken van de ouder
async function functie(naam, body) {
  const { data } = await sb.auth.getSession();
  if (!data.session) throw new Error('Log opnieuw in.');
  const r = await haal(C.supabaseUrl + '/functions/v1/' + naam, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + data.session.access_token, apikey: C.supabaseAnonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({ ok: false, fout: 'Geen geldig antwoord van de server (' + r.status + ')' }));
  // sessie is bij de server niet meer geldig (bv. elders uitgelogd): alleen hier uitloggen; daarna toont de pagina het inlogscherm
  if (r.status === 401) { await lokaalUitloggen(); setTimeout(() => location.reload(), 2500); }
  if (!j.ok) throw new Error(j.fout || 'Er ging iets mis.');
  return j;
}

// serverfunctie zonder inloggen (account maken, herstel met de reservecode)
async function functieOpen(naam, body) {
  const r = await haal(C.supabaseUrl + '/functions/v1/' + naam, {
    method: 'POST', headers: { apikey: C.supabaseAnonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({ ok: false, fout: 'Geen geldig antwoord van de server (' + r.status + ')' }));
  if (!j.ok) throw new Error(j.fout || 'Er ging iets mis.');
  return j;
}

// ---------- inloggen met een accountcode (geen e-mailadres) ----------
// Zelfde berekening als op de server (regels.js, accountInlog): een afgeleid inlogadres (hash) en de code als wachtwoord.
const normaliseerCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const isAccountcode = c => /^[A-HJKMNP-Z2-9]{16}$/.test(normaliseerCode(c));
async function accountInlog(code) {
  const n = normaliseerCode(code);
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('opniveau-ouder:' + n));
  const hex = Array.from(new Uint8Array(h), x => x.toString(16).padStart(2, '0')).join('');
  return { email: 'o' + hex.slice(0, 40) + '@ouder.op-niveau.nl', password: n };
}
async function logInMetCode(code) {
  if (!isAccountcode(code)) throw new Error('Een accountcode heeft 16 tekens, zoals ABCD-EFGH-JKMN-PQRS.');
  const { error } = await sb.auth.signInWithPassword(await accountInlog(code));
  if (error) throw new Error(error.status === 429 ? 'Te veel pogingen. Wacht een kwartier en probeer het opnieuw.' : 'Deze accountcode klopt niet.');
  // alleen de laatste 4 tekens, voor het bewijs van herroepen (de hele code is de inlog en komt nergens op papier)
  try { sessionStorage.setItem('opn-acc4', normaliseerCode(code).slice(-4)); } catch (_) {}
}
// de twee codes tonen om te bewaren; verder() gaat door nadat de ouder heeft aangevinkt dat ze bewaard zijn
function toonCodes({ accountcode, reservecode }, verder) {
  const k = $('#codesKaart');
  $('#cAccount').textContent = accountcode; $('#cReserve').textContent = reservecode;
  $('#cBewaard').checked = false; $('#cVerder').disabled = true;
  $('#cBewaard').onchange = () => { $('#cVerder').disabled = !$('#cBewaard').checked; };
  $('#cPrint').onclick = () => window.print();
  $('#cBestand').onclick = () => {
    const t = `Op Niveau, ouderaccount\n\nAccountcode (om in te loggen): ${accountcode}\nReservecode (als u de accountcode kwijt bent): ${reservecode}\n\nInloggen: https://op-niveau.nl/account.html\nBewaar dit bestand op een veilige plek. Iedereen met de accountcode kan in uw account.\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain;charset=utf-8' })); a.download = 'op-niveau-codes.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $('#cVerder').onclick = async () => { toon(k, false); document.body.classList.remove('codesprint'); await verder(); };
  document.body.classList.add('codesprint');
  toon(k); k.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function inlogFormulier(naDoen) {
  const portaal = !!$('#fAccount');   // ouderportaal: accountcode; beheer en schoolportaal: code per e-mail
  if (portaal) $('#fAccount').addEventListener('submit', async e => {
    e.preventDefault();
    try { await logInMetCode($('#acode').value); } catch (err) { return melding(err.message, true); }
    $('#acode').value = ''; naDoen();
  });
  if (portaal) $('#fHerstel').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const codes = await functieOpen('ouder', { actie: 'herstel', reservecode: $('#rcode').value });
      $('#rcode').value = ''; $('#herstelBlok').open = false;
      toonCodes(codes, async () => { await logInMetCode(codes.accountcode); naDoen(); });
    } catch (err) { melding(err.message, true); }
  });
  // oude accounts met een e-mailadres: nog één keer met een code per e-mail, daarna een accountcode (zie portaal.js)
  let mail = '';
  $('#fMail').addEventListener('submit', async e => {
    e.preventDefault(); mail = $('#email').value.trim().toLowerCase();
    const knop = e.submitter; if (knop) knop.disabled = true;
    const { error } = await sb.auth.signInWithOtp({ email: mail, options: { shouldCreateUser: !portaal } });
    if (knop) knop.disabled = false;
    if (error) return melding(error.status === 429 ? 'Even wachten: er is net al een code gestuurd.' : portaal ? 'Versturen lukte niet. Bestaat er een account met dit e-mailadres?' : 'Versturen lukte niet: ' + error.message, true);
    $('#naarMail').textContent = mail; toon('#fMail', false); toon('#fCode'); $('#otp').focus();
  });
  $('#fCode').addEventListener('submit', async e => {
    e.preventDefault();
    const { error } = await sb.auth.verifyOtp({ email: mail, token: $('#otp').value.replace(/\D/g, ''), type: 'email' });
    if (error) return melding('Deze code klopt niet of is verlopen.', true);
    $('#otp').value = ''; naDoen();
  });
  $('#anderMail').addEventListener('click', () => { toon('#fCode', false); toon('#fMail'); });
}
