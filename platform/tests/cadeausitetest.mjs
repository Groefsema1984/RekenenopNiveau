// Browsertest van het cadeau op de site (cadeau.html en inwisselen in account.html), met een nagebootste Supabase.
// Nodig: python3 -m http.server 8766 --directory platform/site. Met FOTO=<map> maakt hij ook schermafbeeldingen.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const FOTO = process.env.FOTO, SB = 'https://test.supabase.co', CODE = 'OPN-K7QX-M4TB-9WHC';
const gebruiker = { id: '11111111-1111-1111-1111-111111111111', email: '', aud: 'authenticated', role: 'authenticated' };
const CODES = { accountcode: 'ABCD-EFGH-JKMN-PQRS', reservecode: 'TUVW-XYZ2-3456-789A' };
const st = { acties: [], kinderen: [], cadeau: null, betaald: false };
const prijzen = { proef: { bedrag: '0.01', dagen: 7 }, pakketten: { compleet: { maand: '7.95', jaar: '49.00' }, rekenen: { maand: '3.95', jaar: '29.00' } }, extra: {}, korting: [0, 0.2, 0.3, 0.4], aankopen: {} };
const status = () => ({ ok: true, abonnement: st.cadeau ? { pakket: 'compleet', extra: [], plan: 'jaar', status: 'actief', betaald_tot: st.cadeau.tot, bedrag: null } : null, toegang: { ok: !!st.cadeau, tot: st.cadeau && +new Date(st.cadeau.tot) },
  proefMogelijk: !st.cadeau, gratis: false, cadeau: st.cadeau, cadeauGeweest: !!st.cadeau, kinderen: st.kinderen.length, prijzen, aankopen: [], voorwaarden: '2026-12-30-gratis-maand' });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, deviceScaleFactor: FOTO ? 2 : 1 });
const page = await ctx.newPage();
page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
page.on('console', m => { if (m.type() === 'error' && /Content Security Policy/.test(m.text())) { fouten++; console.log('✗ CSP: ' + m.text()); } });
page.on('dialog', d => d.accept());
await page.route('https://www.mollie.com/**', r => r.fulfill({ contentType: 'text/html', body: 'Mollie' }));
await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{},toon:['rekenen','taal','topo','engels','lezen','compleet']};` }));
await page.route(SB + '/**', async r => {
  const u = new URL(r.request().url()), body = r.request().postData();
  const json = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
  const sessie = () => json({ access_token: 'h.' + Buffer.from(JSON.stringify({ sub: gebruiker.id, exp: 9999999999 })).toString('base64url') + '.s', token_type: 'bearer', expires_in: 3600, expires_at: 9999999999, refresh_token: 'r', user: gebruiker });
  if (u.pathname === '/auth/v1/token') { const b = JSON.parse(body); gebruiker.email = b.email; return sessie(); }
  if (u.pathname === '/auth/v1/logout') return r.fulfill({ status: 204 });
  if (u.pathname === '/functions/v1/ouder') {
    const d = JSON.parse(body); st.acties.push(d.actie);
    if (d.actie === 'cadeau_kopen') { st.koop = d; st.zonderInlog = !r.request().headers().authorization; return json({ ok: true, betaalUrl: 'https://www.mollie.com/checkout/cadeau', geheim: 'gz_' + 'a'.repeat(43) }); }
    if (d.actie === 'cadeau_herroepen') { st.herroepen = true; return json({ ok: true, status: 'herroepen', terugbetaald: '49.00' }); }
    if (d.actie === 'cadeau_ophalen') return json(st.herroepen ? { ok: true, status: 'herroepen', bedrag: '49.00', herroepen: { op: '2026-12-14T06:00:00Z', terugbetaald: '49.00' } } : st.betaald ? { ok: true, status: 'betaald', bedrag: '49.00', code: CODE, geldigTot: '2027-12-11T05:00:00Z', ingewisseld: false, herroepenTot: '2026-12-25T05:00:00Z' } : { ok: true, status: 'open' });
    if (d.actie === 'account_maken') return json(Object.assign({ ok: true }, CODES));
    if (d.actie === 'kind_toevoegen') { st.kinderen.push({ id: 'k0', bijnaam: d.bijnaam, groep: d.groep, aangemaakt: new Date().toISOString() }); return json({ ok: true }); }
    if (d.actie === 'cadeau_inwisselen') { st.inwissel = d; st.cadeau = { tot: '2027-12-11T05:00:00Z', kinderen: 1 }; return json({ ok: true, cadeau: st.cadeau }); }
    if (d.actie === 'status') return json(status());
    if (d.actie === 'weekoverzicht') return json({ ok: true, kinderen: [] });
    if (d.actie === 'koppellinks') return json({ ok: true, verloopt: Date.now() + 6048e5, kinderen: [] });
    return json({ ok: false, fout: 'onbekend' }, 400);
  }
  if (u.pathname === '/rest/v1/kinderen') return json(st.kinderen);
  if (u.pathname === '/rest/v1/voortgang' || u.pathname === '/rest/v1/apparaten') return json([]);
  return json({ message: 'niet nagebootst' }, 404);
});
const foto = async (naam, sel) => { if (FOTO) await (sel ? page.locator(sel) : page).screenshot({ path: `${FOTO}/${naam}.png`, ...(sel ? {} : { fullPage: true }) }); };
try {
  // 1. kopen zonder account
  await page.goto('http://127.0.0.1:8766/cadeau.html');
  ok(await page.isVisible('#koopKnop') && (await page.textContent('#kopen')).includes('€49'), 'cadeaupagina: aanbod met €49 en koopknop');
  await foto('1-cadeau-kopen');
  await page.click('#koopKnop');
  ok(!st.koop, 'zonder vinkje bij de voorwaarden: niet kopen');
  await page.check('#kAkkoord'); await page.click('#koopKnop');
  await page.waitForURL('https://www.mollie.com/**');
  ok(st.koop && st.koop.akkoord === '2026-12-30-gratis-maand' && st.zonderInlog, 'kopen: zonder account, met de voorwaardenversie, naar iDEAL');
  // 2. terug van iDEAL: eerst nog open, dan betaald → de cadeaukaart
  setTimeout(() => { st.betaald = true; }, 1500);
  await page.goto('http://127.0.0.1:8766/cadeau.html?betaling=terug');
  await page.waitForSelector('#kaartVak:not(.verborgen)', { timeout: 15000 });
  ok((await page.textContent('#ckCode')) === CODE && await page.$('#ckQr svg'), 'terug van iDEAL: cadeaukaart met code en QR-code');
  ok(await page.isVisible('#ckTerug'), 'koper kan binnen 14 dagen terugdraaien');
  await page.waitForTimeout(600);
  await foto('2-cadeaukaart', '#kaartVak');
  await page.emulateMedia({ media: 'print' }); await foto('3-cadeaukaart-afdrukken'); await page.emulateMedia({ media: 'screen' });
  // herroepen (EU-herroepingsfunctie): zichtbare knop, bevestigen, ontvangstbewijs
  ok((await page.textContent('#ckTerugKnop')).includes('Overeenkomst herroepen'), 'herroepknop heet "Overeenkomst herroepen"');
  await page.click('#ckTerugKnop'); await page.waitForSelector('#ckBewijs:not(.verborgen)');
  const bw = await page.textContent('#ckBewijs');
  ok(st.acties.includes('cadeau_herroepen') && bw.includes('Bevestiging van herroepen') && bw.includes('€ 49,00') && await page.isVisible('#ckBewijsPrint'), 'na herroepen: ontvangstbewijs met bedrag, om af te drukken');
  ok(bw.includes('alleen in deze browser') && await page.isVisible('#ckBewijsBestand'), 'bewijs: knop Bewaar als bestand en uitleg dat het alleen in deze browser staat');
  await page.reload(); await page.waitForSelector('#cadeauLijst button');
  ok((await page.textContent('#cadeauLijst')).includes('herroepen'), 'later terug: herroepen cadeau staat in de lijst');
  await page.click('#cadeauLijst button'); await page.waitForSelector('#ckBewijs:not(.verborgen)');
  ok((await page.textContent('#ckBewijs')).includes('€ 49,00') && !(await page.isVisible('#kaartVak')), 'later terug: bewijs opnieuw te openen, zonder kaart');
  // 3. inwisselen via de link op de kaart: nieuw account met één kind
  await page.goto(`http://127.0.0.1:8766/account.html?aanmelden=1&cadeau=1#c=${CODE}`);
  ok(await page.isVisible('#stapCadeau') && await page.isHidden('#kiesStap') && (await page.inputValue('#cdCode')) === CODE, 'inwissellink: cadeaustap met de code al ingevuld');
  await page.fill('#cdBijnaam', 'Vos'); await page.selectOption('#cdGroep', 'groep 5');
  await foto('4-inwisselen');
  await page.click('#cdKnop');
  ok(!st.inwissel && await page.isVisible('.veldmelding'), 'zonder vinkje: melding bij het vinkje');
  await page.check('#cdAkkoord'); await page.click('#cdKnop');
  await page.waitForSelector('#codesKaart:not(.verborgen)', { timeout: 10000 });
  ok(st.inwissel && st.inwissel.code === 'K7QXM4TB9WHC' && st.kinderen.length === 1, 'inwisselen: account gemaakt, kind toegevoegd, code ingewisseld');
  ok(!st.acties.includes('start') && !st.acties.includes('kopen'), 'inwisselen: geen betaling');
  await page.check('#cBewaard'); await page.click('#cVerder');
  await page.waitForSelector('#abonnement .status');
  const ab = (await page.textContent('#abonnement')).replace(/\s+/g, ' ');
  ok(ab.includes('Cadeau') && ab.includes('Compleet op Niveau') && ab.includes('10 december 2027') && !/€/.test(ab), 'portaal: cadeau Compleet tot en met 10 december 2027, geen bedrag');
  await foto('5-portaal-cadeau', '#abonnement');
} catch (e) { fouten++; console.log('✗ ' + e.message); }
await browser.close();
console.log(`\nCadeau op de site: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
