// Browsertest van het ouderportaal met een nagebootste Supabase (alle verzoeken onderschept).
// Nodig: python3 -m http.server 8766 --directory platform/site
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };

const SB = 'https://test.supabase.co';
const gebruiker = { id: '11111111-1111-1111-1111-111111111111', email: 'ouder@voorbeeld.nl', aud: 'authenticated', role: 'authenticated' };
const st = { kinderen: [], abonnement: null, toegang: { ok: false }, proefMogelijk: true, verzoeken: [] };
const status = () => ({ ok: true, abonnement: st.abonnement, toegang: st.toegang, proefMogelijk: st.proefMogelijk, prijzen: { proef: { bedrag: '1.00', dagen: 14 }, pakketten: { rekenen: { maand: '3.00', jaar: '30.00' }, taal: { maand: '3.00', jaar: '30.00' }, combi: { maand: '5.00', jaar: '50.00' } } }, voorwaarden: '2026-11-30' });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
page.on('dialog', d => d.accept());
await page.route('https://www.mollie.com/**', r => r.fulfill({ contentType: 'text/html', body: 'Mollie' }));
await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{}};` }));
await page.route(SB + '/**', async r => {
  const u = new URL(r.request().url()), m = r.request().method(), body = r.request().postData();
  const json = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
  st.verzoeken.push(m + ' ' + u.pathname);
  if (u.pathname === '/auth/v1/otp') return json({});
  if (u.pathname === '/auth/v1/verify') return json({ access_token: 'h.' + Buffer.from(JSON.stringify({ sub: gebruiker.id, exp: 9999999999 })).toString('base64url') + '.s', token_type: 'bearer', expires_in: 3600, expires_at: 9999999999, refresh_token: 'r', user: gebruiker });
  if (u.pathname === '/auth/v1/logout') return r.fulfill({ status: 204 });
  if (u.pathname === '/functions/v1/ouder') {
    const d = JSON.parse(body);
    if (d.actie === 'status') return json(status());
    if (d.actie === 'start') { st.start = d; return json({ ok: true, betaalUrl: 'https://www.mollie.com/checkout/test' }); }
    if (d.actie === 'koppelcode') return json({ ok: true, code: 'ABCD-EFGH', link: 'https://rekenenopniveau.nl/?koppel=ABCD-EFGH', verloopt: Date.now() + 9e5 });
    if (d.actie === 'opzeggen') { st.abonnement.status = 'opgezegd'; return json({ ok: true }); }
    return json({ ok: false, fout: 'onbekend' }, 400);
  }
  if (u.pathname === '/rest/v1/kinderen') {
    if (m === 'GET') return json(st.kinderen);
    if (m === 'POST') { const k = JSON.parse(body); st.kinderen.push(Object.assign({ id: 'k' + st.kinderen.length, aangemaakt: new Date().toISOString() }, Array.isArray(k) ? k[0] : k)); return r.fulfill({ status: 201, headers: { 'access-control-allow-origin': '*' }, body: '' }); }
  }
  if (u.pathname === '/rest/v1/voortgang') return json([{ kind_id: 'k0', app: 'rekenen', staat: { niv: 6, aantal: 120, week: { '2026-W48': 1800 } }, bijgewerkt: new Date().toISOString() }]);
  if (u.pathname === '/rest/v1/apparaten') return json([]);
  return json({ message: 'niet nagebootst' }, 404);
});
try {
  await page.goto('http://127.0.0.1:8766/account.html');
  await page.fill('#email', 'ouder@voorbeeld.nl'); await page.click('#fMail button[type=submit]');
  await page.waitForSelector('#fCode:not(.verborgen)'); ok(true, 'code gevraagd');
  await page.fill('#otp', '123456'); await page.click('#fCode button[type=submit]');
  await page.waitForSelector('#portaal:not(.verborgen)');
  await page.waitForSelector('#startKnop');
  ok((await page.textContent('#abonnement')).includes('14 dagen voor €1') && (await page.textContent('#abonnement')).includes('€5 per maand'), 'proefaanbod met combiprijs zichtbaar');
  await page.click('#startKnop'); await page.waitForSelector('.melding');
  ok((await page.textContent('.melding')).includes('vinkjes') && !st.start, 'zonder vinkjes niet starten');
  await page.check('input[name=pakket][value=taal]'); await page.check('input[value=jaar]'); await page.check('#vAkkoord'); await page.check('#vDirect');
  await Promise.all([page.waitForURL(/mollie\.com/).catch(() => {}), page.click('#startKnop')]);
  ok(st.start && st.start.plan === 'jaar' && st.start.pakket === 'taal' && st.start.akkoord === '2026-11-30' && st.start.directStarten === true && !('bedrag' in st.start), 'start stuurt alleen plan en akkoord (geen bedrag)');
  // terug van Mollie met een lopende proef
  st.abonnement = { pakket: 'combi', plan: 'jaar', status: 'proef', proef_eind: new Date(Date.now() + 14 * 864e5).toISOString(), betaald_tot: new Date(Date.now() + 14 * 864e5).toISOString() };
  st.toegang = { ok: true, status: 'proef' }; st.proefMogelijk = false;
  await page.goto('http://127.0.0.1:8766/account.html?betaling=terug');
  await page.waitForSelector('text=Proefperiode');
  ok((await page.textContent('#abonnement')).includes('Rekenen + Taal · €50 per jaar'), 'proef, pakket en jaarprijs getoond');
  await page.click('#kindNieuwKnop'); await page.fill('#kNaam', 'Mila'); await page.selectOption('#kGroep', 'groep 5');
  await page.click('#fKind button[type=submit]'); await page.waitForSelector('text=Mila');
  ok(st.kinderen.length === 1 && st.kinderen[0].groep === 'groep 5' && !('ouder_id' in st.kinderen[0]), 'kind toegevoegd zonder ouder_id vanuit de browser');
  ok((await page.textContent('#kinderen')).includes('niveau 6 · 120 opgaven · 30 min.'), 'voortgang samengevat');
  await page.click('[data-koppel="k0"][data-app="rekenen"]'); await page.waitForSelector('#koppelKaart:not([hidden])');
  ok((await page.textContent('#kpCode')) === 'ABCD-EFGH', 'koppelcode getoond');
  st.kinderen.push({ id: 'k9', naam: '<img src=x onerror=alert(1)>', groep: 'groep 3' });
  await page.reload(); await page.waitForSelector('text=Mila');
  ok(!(await page.$('#kinderen img')), 'naam wordt niet als HTML uitgevoerd');
  const breed = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  ok(!breed, 'geen horizontaal scrollen op de telefoon');
  await page.click('summary:has-text("Abonnement opzeggen")'); await page.click('#opzeggen');
  await page.waitForSelector('text=U heeft opgezegd');
  ok(true, 'opzeggen werkt');
} finally { await browser.close(); }
console.log(`\nOuderportaal: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
