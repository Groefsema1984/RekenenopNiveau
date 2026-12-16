// Dagelijkse rooktest op de ECHTE server (Supabase), zonder testgegevens en zonder geheimen.
// Controleert dat de functies voor scholen, de klascode en de voorleesstem bereikbaar zijn, de database antwoordt
// en de beveiliging (alleen eigen websites, foute codes geweigerd) werkt. Er wordt niets aangemaakt of gewijzigd:
// alleen een foute docentcode en een foute klascode (tellen mee in de rem, 1x per dag is verwaarloosbaar) en een
// korte zin die al in de stemcache staat.
// Gebruik: node tools/rooktest-server.mjs   (BASIS=https://<project>.supabase.co om een ander project te testen)
const BASIS = (process.env.BASIS || 'https://pgdnappzbdlukhtjpkhk.supabase.co').replace(/\/$/, '') + '/functions/v1/';
const ORIGIN = 'https://rekenenopniveau.nl';
let fouten = 0;
const ok = (v, t) => { console.log((v ? '✓ ' : '✗ ') + t); if (!v) fouten++; };
async function post(pad, body, origin = ORIGIN) {
  const r = await fetch(BASIS + pad, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8', origin }, body: JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { status: r.status, j, cors: r.headers.get('access-control-allow-origin') };
}
async function stap(naam, fn) { try { await fn(); } catch (e) { ok(false, naam + ': ' + (e.message || e)); } }

await stap('scholen', async () => {
  const r = await post('school?app=rekenen', { actie: 'overzicht', docentcode: 'KU-ROOKT-ESTZZ' });
  ok(r.status === 403 && r.j && r.j.ok === false && /klopt niet/i.test(r.j.fout || ''), `scholen: foute docentcode netjes geweigerd (HTTP ${r.status})`);
  ok(r.cors === ORIGIN, 'scholen: eigen website toegestaan (CORS)');
  const v = await post('school?app=rekenen', { actie: 'overzicht', docentcode: 'KU-ROOKT-ESTZZ' }, 'https://kwaad.example');
  ok(v.status === 403 && v.cors !== 'https://kwaad.example', 'scholen: andere website geweigerd');
});
await stap('klascode', async () => {
  const r = await post('klaslijst', { actie: 'lijst_ophalen', code: 'ZZZZZ2' }, 'https://topoopniveau.nl');
  ok(r.status === 404 && r.j && /klopt niet/.test(r.j.fout || ''), `klascode: database bereikbaar, foute code geweigerd (HTTP ${r.status})`);
});
await stap('voorleesstem', async () => {
  const r = await post('stem', { taal: 'nl', t: 'Goed zo!' });
  if (r.status === 429 || (r.j && r.j.vol)) { ok(true, 'voorleesstem: bereikbaar (daglimiet vol, apps gebruiken tijdelijk de apparaatstem)'); return; }
  ok(r.status === 200 && r.j && r.j.ok && /^https:\/\//.test(r.j.url || ''), `voorleesstem: geeft een geluidsbestand (HTTP ${r.status})`);
  if (r.j && r.j.url) { const a = await fetch(r.j.url, { method: 'HEAD' }); ok(a.ok, `voorleesstem: geluidsbestand te downloaden (HTTP ${a.status})`); }
});
console.log(fouten ? `\nrooktest: ${fouten} fout(en)` : '\nrooktest: echte server werkt');
process.exit(fouten ? 1 : 0);
