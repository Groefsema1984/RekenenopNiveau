// Browsertest: in het ouderportaal een overhoring van school klaarzetten voor Topo op Niveau (nagebootste Supabase).
// Nodig: python3 -m http.server 8766 --directory platform/site   (de lijst met plekken wordt ook nagebootst)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const SB = 'https://test.supabase.co', POORT = process.env.POORT || 8766;
const gebruiker = { id: '11111111-1111-1111-1111-111111111111', email: '', aud: 'authenticated', role: 'authenticated' };
const LIJST = { v: 1, gebieden: [
  { id: 'nl', naam: 'Nederland', lagen: [{ nr: 1, naam: 'Provincies', sets: [{ id: 'nl-1', naam: 'Provincies', items: ['prov:groningen', 'prov:friesland', 'prov:drenthe'] }] },
    { nr: 3, naam: 'Basistopo', sets: [{ id: 'nl-3a', naam: 'Grote plaatsen', items: ['plaats:nl:amsterdam', 'plaats:nl:assen'] }] }],
    items: { 'prov:groningen': ['Groningen', 'land'], 'prov:friesland': ['Friesland', 'land'], 'prov:drenthe': ['Drenthe', 'land'], 'plaats:nl:amsterdam': ['Amsterdam', 'plaats'], 'plaats:nl:assen': ['Assen', 'plaats'], 'plaats:nl:eelde': ['Eelde', 'plaats'] } },
  { id: 'eu', naam: 'Europa', lagen: [{ nr: 1, naam: 'Landen', sets: [{ id: 'eu-1', naam: 'Buren', items: ['land:BEL', 'land:DEU'] }] }], items: { 'land:BEL': ['België', 'land'], 'land:DEU': ['Duitsland', 'land'] } }] };
const st = { overhoringen: [], verzoeken: [] };
const status = () => ({ ok: true, abonnement: { pakket: 'compleet', plan: 'jaar', status: 'actief', betaald_tot: '2027-12-01', extra: [] }, toegang: { ok: true }, proefMogelijk: false, gratis: false, kinderen: 1, prijzen: { pakketten: { compleet: { maand: '7.95', jaar: '49.00' } }, extra: {}, korting: [0, 0.2, 0.3, 0.4], aankopen: {} }, aankopen: [], voorwaarden: '2026-12-09-compleet' });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
page.on('dialog', d => d.accept());
await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{}};` }));
await page.route('https://topoopniveau.nl/data/lijst.json', r => { st.lijstGehaald = true; r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(LIJST) }); });
await page.route(SB + '/**', async r => {
  const u = new URL(r.request().url()), body = r.request().postData();
  const json = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
  if (u.pathname === '/auth/v1/token') { gebruiker.email = JSON.parse(body).email; return json({ access_token: 'h.' + Buffer.from(JSON.stringify({ sub: gebruiker.id, exp: 9999999999 })).toString('base64url') + '.s', token_type: 'bearer', expires_in: 3600, expires_at: 9999999999, refresh_token: 'r', user: gebruiker }); }
  if (u.pathname === '/functions/v1/ouder') {
    const d = JSON.parse(body); st.verzoeken.push(d);
    if (d.actie === 'status') return json(status());
    if (d.actie === 'weekoverzicht') return json({ ok: true, kinderen: [] });
    if (d.actie === 'koppellinks') return json({ ok: true, kinderen: [] });
    if (d.actie === 'overhoring') {
      if (d.wis) { st.overhoringen.find(o => o.id === d.wis).weg = true; return json({ ok: true }); }
      st.overhoringen.push(Object.assign({ id: 'o' + st.overhoringen.length, u: 1 }, d.overhoring)); return json({ ok: true });
    }
    return json({ ok: false, fout: 'onbekend' }, 400);
  }
  if (u.pathname === '/rest/v1/kinderen') return json([{ id: 'k0', bijnaam: 'Vos', groep: 'groep 6', aangemaakt: '2026-12-01' }]);
  if (u.pathname === '/rest/v1/voortgang') return json([{ kind_id: 'k0', app: 'topo', staat: { overhoringen: st.overhoringen }, bijgewerkt: new Date().toISOString() }]);
  if (u.pathname === '/rest/v1/apparaten') return json([]);
  return json({ message: 'niet nagebootst' }, 404);
});
try {
  await page.goto(`http://127.0.0.1:${POORT}/account.html`); await page.waitForSelector('#fAccount:not(.verborgen)');
  await page.fill('#acode', 'abcd efgh jkmn pqrs'); await page.click('#fAccount button[type=submit]'); await page.waitForSelector('#portaal:not(.verborgen)');
  await page.waitForSelector('details.ov');
  ok((await page.textContent('details.ov summary')).includes('Overhoring van school'), 'portaal: bij het kind staat "Overhoring van school" (Topo)');
  ok(!st.lijstGehaald, 'portaal: de lijst met plekken laadt pas als de ouder een overhoring klaarzet');
  await page.click('details.ov summary'); await page.click('[data-ovnieuw="k0"]'); await page.waitForSelector('#ovVinkjes label');
  ok(st.lijstGehaald && (await page.$$('#ovVinkjes input')).length === 3, 'formulier: eerste onderdeel met 3 provincies');
  await page.click('#ovAlle');
  ok((await page.textContent('#ovTel')).includes('3 plekken'), 'formulier: alles aan = 3 plekken');
  await page.fill('#ovZoek', 'eel'); await page.waitForSelector('#ovVinkjes label:has-text("Eelde")');
  await page.check('[data-ovi="plaats:nl:eelde"]'); await page.fill('#ovZoek', '');
  await page.waitForSelector('[data-ovi="plaats:nl:eelde"]');
  ok((await page.textContent('#ovTel')).includes('4 plekken'), 'formulier: zoeken en een losse plek toevoegen (blijft in de lijst staan)');
  await page.uncheck('[data-ovi="prov:drenthe"]');
  await page.fill('#ovNaam', 'Topo blok 3'); await page.fill('#ovDatum', '2027-01-20');
  if (process.env.SCHERM) await page.screenshot({ path: process.env.SCHERM, fullPage: true });
  await page.click('#ovOpslaan'); await page.waitForSelector('.ovlijst li');
  const v = st.verzoeken.find(x => x.actie === 'overhoring');
  ok(v && v.kind === 'k0' && v.overhoring.gebied === 'nl' && v.overhoring.items.sort().join() === 'plaats:nl:eelde,prov:friesland,prov:groningen' && v.overhoring.naam === 'Topo blok 3' && v.overhoring.datum === '2027-01-20', 'opslaan: juiste plekken, naam en datum naar de server');
  ok((await page.textContent('.ovlijst')).includes('Topo blok 3') && (await page.textContent('.ovlijst')).includes('3 plekken'), 'na opslaan: overhoring in de lijst bij het kind');
  if (process.env.SCHERM2) await page.screenshot({ path: process.env.SCHERM2, fullPage: true });
  await page.click('[data-ovwis="o0"]'); await page.waitForFunction(() => !document.querySelector('.ovlijst'));
  ok(st.verzoeken.some(x => x.actie === 'overhoring' && x.wis === 'o0'), 'weghalen: verzoek naar de server, lijst weer leeg');
} catch (e) { fouten++; console.log('✗ ' + e.message); }
await browser.close();
console.log(`\nOverhoring in het portaal: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
