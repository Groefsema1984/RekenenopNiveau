// Browsertest van de maandcode (een maand gratis, Sander 23-12): aanmelden met de link uit het beheer, met een nagebootste Supabase.
// Nodig: python3 -m http.server 8766 --directory platform/site. Met FOTO=<map> maakt hij ook schermafbeeldingen.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const FOTO = process.env.FOTO, SB = 'https://test.supabase.co', CODE = 'OPN-K7QX-M4TB-9WHC';
const gebruiker = { id: '11111111-1111-1111-1111-111111111111', email: '', aud: 'authenticated', role: 'authenticated' };
const CODES = { accountcode: 'ABCD-EFGH-JKMN-PQRS', reservecode: 'TUVW-XYZ2-3456-789A' };
const st = { acties: [], kinderen: [], cadeau: null, betaald: false, maand: null };
const prijzen = { proef: { bedrag: '0.01', dagen: 7 }, pakketten: { compleet: { maand: '7.95', jaar: '49.00' }, rekenen: { maand: '3.95', jaar: '29.00' } }, extra: {}, korting: [0, 0.2, 0.3, 0.4], aankopen: {} };
const status = () => ({ ok: true, abonnement: st.maand ? { pakket: 'compleet', extra: [], plan: 'maand', status: 'actief', betaald_tot: st.maand.tot, bedrag: null } : null, toegang: { ok: !!st.maand && !st.dicht, tot: st.maand && +new Date(st.maand.tot) },
  proefMogelijk: !st.maand, gratis: !!st.maand, maandcode: !!st.maand, maandVerder: st.maandVerder || null, cadeau: null, cadeauGeweest: false, kinderen: st.kinderen.length, prijzen, aankopen: [], voorwaarden: '2026-12-31-nieuwjaar' });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, deviceScaleFactor: FOTO ? 2 : 1 });
const page = await ctx.newPage();
page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
page.on('console', m => { if (m.type() === 'error' && /Content Security Policy/.test(m.text())) { fouten++; console.log('✗ CSP: ' + m.text()); } });
page.on('dialog', d => d.accept());
await page.route('https://www.mollie.com/**', r => r.fulfill({ contentType: 'text/html', body: 'Mollie' }));
let ACTIE = '';   // nieuwjaarsactie: config.js actie (onderaan getest)
await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{},toon:['rekenen','taal','topo','engels','lezen','compleet']${ACTIE}};` }));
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
    if (d.actie === 'maandcode_inwisselen') { st.inwissel = d; st.maand = { tot: '2027-01-22T06:00:00Z', dagen: 30 }; return json({ ok: true, maand: st.maand }); }
    if (d.actie === 'cadeau_inwisselen') { st.inwissel = d; st.cadeau = { tot: '2027-12-11T05:00:00Z', kinderen: 1 }; return json({ ok: true, cadeau: st.cadeau }); }
    if (d.actie === 'status') return json(status());
    if (d.actie === 'weekoverzicht') return json({ ok: true, kinderen: [] });
    if (d.actie === 'maand_terugblik') return json({ ok: true, dagen: 27, kinderen: [{ id: 'k0', bijnaam: 'Vos', dagen: 16, apps: [
      { app: 'rekenen', cijfers: { opgaven: 210, pGoed: 84, minuten: 190, dagen: 14, gehaald: [5, 6] } }, { app: 'taal', cijfers: { opgaven: 95, pGoed: 45, minuten: 80, dagen: 9, gehaald: [] } },
      { app: 'topo', cijfers: { opgaven: 12, pGoed: null, minuten: 6, dagen: 2, gehaald: [] } }] } ] });
    if (d.actie === 'start') { st.start = d; return json({ ok: true, betaalUrl: 'https://www.mollie.com/checkout/verder' }); }
    if (d.actie === 'koppellinks') return json({ ok: true, verloopt: Date.now() + 6048e5, kinderen: [] });
    return json({ ok: false, fout: 'onbekend' }, 400);
  }
  if (u.pathname === '/rest/v1/kinderen') return json(st.kinderen);
  if (u.pathname === '/rest/v1/voortgang' || u.pathname === '/rest/v1/apparaten') return json([]);
  return json({ message: 'niet nagebootst' }, 404);
});
const foto = async (naam, sel) => { if (FOTO) await (sel ? page.locator(sel) : page).screenshot({ path: `${FOTO}/${naam}.png`, ...(sel ? {} : { fullPage: true }) }); };
try {
  await page.goto('http://127.0.0.1:8766/account.html?aanmelden=1&maand=vrienden');
  ok(await page.isVisible('#stapMaand') && await page.isHidden('#kiesStap') && (await page.inputValue('#mdCode')) === 'VRIENDEN', 'maandlink: stap "een maand gratis" met de code al ingevuld');
  const uitleg = await page.textContent('#stapMaand');
  ok(uitleg.includes('nooit iets afgeschreven') && uitleg.includes('stopt het vanzelf') && !/€/.test(uitleg), 'maandstap: geen bedrag, niets afgeschreven, stopt vanzelf');
  await page.fill('#mdBijnaam', 'Vos'); await page.selectOption('#mdGroep', 'groep 5');
  await foto('maand-1-aanmelden');
  await page.click('#mdKnop');
  ok(!st.inwissel && await page.isVisible('.veldmelding'), 'zonder vinkje: melding bij het vinkje');
  await page.check('#mdAkkoord'); await page.click('#mdKnop');
  await page.waitForSelector('#codesKaart:not(.verborgen)', { timeout: 10000 });
  ok(st.inwissel && st.inwissel.code === 'VRIENDEN' && st.inwissel.akkoord && st.kinderen.length === 1, 'maandcode: account gemaakt, kind toegevoegd, code ingewisseld');
  ok(!st.acties.includes('start') && !st.acties.includes('kopen'), 'maandcode: geen betaling');
  await page.check('#cBewaard'); await page.click('#cVerder');
  await page.waitForSelector('#abonnement .status');
  const ab = (await page.textContent('#abonnement')).replace(/\s+/g, ' ');
  ok(ab.includes('Gratis maand') && ab.includes('22 januari 2027') && ab.includes('wordt er niets afgeschreven') && !/€/.test(ab), 'portaal: gratis maand tot en met 22 januari 2027, geen bedrag');
  await foto('maand-2-portaal', '#abonnement');
  // einde van de gratis maand (wens 27, 29-12): agendaknop bij de start, in de laatste 7 dagen terugblik en zelf kiezen
  ok(await page.isVisible('#agendaKnop') && ab.includes('5 dagen vóór het einde van de gratis maand') && ab.includes('Verder oefenen na de gratis maand is betaald'), 'gratis maand: herinnering 5 dagen vooraf en vanaf het begin duidelijk dat verder betaald is');
  ok(await page.isHidden('#startKnop'), 'gratis maand: eerder dan de laatste week geen koopknop');
  ok(await page.isHidden('#eindeKaart') && (await page.textContent('#stapLijst')).includes('Zet de einddatum in uw agenda'), 'gratis maand: nog geen eindkaart, wel de stap "Zet de einddatum in uw agenda"');
  ok((await page.textContent('#codesKaart')).includes('onder Uw gegevens, bij Nieuwe accountcode maken'), 'codescherm: de namen kloppen met het portaal');
  const eind = new Date(Date.now() + 3 * 864e5).toISOString();
  st.maand.tot = eind; st.maandVerder = eind;
  await page.reload(); await page.waitForSelector('#maandTerugblik .weekkind', { timeout: 10000 });
  const tb = (await page.textContent('#maandTerugblik')).replace(/\s+/g, ' ');
  ok(tb.includes('Zo ging uw gratis maand') && tb.includes('Vos oefende op 16 dagen, samen 276 minuten en 317 opgaven') && tb.includes('Oefentijd per vak: Rekenen 190 min, Taal 80 min, Topo 6 min') && tb.includes('Een niveau omhoog: Rekenen (2 keer)') && tb.includes('Vraagt nog oefening: Taal'), 'laatste week: terugblik per kind (dagen over alle vakken, oefentijd, niveaus omhoog, oefening pas onder 50%)');
  { const ek = (await page.textContent('#eindeKaart')).replace(/\s+/g, ' ');
    ok(await page.isVisible('#eindeKaart') && ek.includes('Uw gratis maand loopt tot en met') && ek.includes('niets afgeschreven') && !/€/.test(ek), 'laatste week: rustige kaart bovenaan met de datum, zonder prijs');
    const y = await page.$eval('#eindeKaart', e => e.getBoundingClientRect().top), yr = await page.$eval('#resultatenKaart', e => e.getBoundingClientRect().top);
    ok(y < yr, 'laatste week: de kaart staat boven Resultaten');
    await page.click('#eindeNaar'); await page.waitForTimeout(700);
    ok(Math.abs(await page.$eval('#abonnement', e => e.getBoundingClientRect().top)) < 80, 'laatste week: de knop springt naar Abonnement'); }
  const ab2 = (await page.textContent('#abonnement')).replace(/\s+/g, ' ');
  ok(ab2.includes('Verder na uw gratis maand?') && ab2.includes('geen extra gratis week') && ab2.includes('stopt het vanzelf') && await page.isChecked('input[name=pakket][value=compleet]') && !(await page.isChecked('input[name=plan][value=jaar]')) && !(await page.isChecked('input[name=plan][value=maand]')), 'laatste week: kiezen, geen termijn vooraf aangevinkt, geen extra gratis week');
  ok((await page.textContent('#startKnop')).includes('Verder na mijn gratis maand') && await page.isHidden('#agendaKnop'), 'laatste week: knop "Verder na mijn gratis maand"');
  ok((await page.textContent('#verderBedrag')).includes('Kies per maand of per jaar'), 'laatste week: eerst kiezen, dan bedrag');
  await page.click('label:has(input[name=plan][value=jaar])');
  const vb = (await page.textContent('#verderBedrag')).replace(/\s+/g, ' ');
  ok(vb.includes('U betaalt nu €49 per jaar voor 1 kind') && vb.includes('De betaalde periode begint op'), 'laatste week: bedrag van nu en begindatum bij de knop');
  await page.click('label:has(input[name=plan][value=maand])');
  ok((await page.textContent('#verderBedrag')).includes('€7,95 per maand'), 'laatste week: bedrag past zich aan bij per maand');
  await page.click('label:has(input[name=plan][value=jaar])');
  await foto('maand-3-laatste-week', '#abonnement');
  // na afloop (de 7 extra dagen): de kaart zegt tot wanneer het nog open is, en de betaalde periode begint vandaag
  { const voorbij = new Date(Date.now() - 864e5).toISOString(); st.maand.tot = voorbij; st.maandVerder = voorbij;
    await page.reload(); await page.waitForSelector('#eindeKaart:not(.verborgen)');
    ok((await page.textContent('#eindeKaart')).includes('Uw gratis maand is voorbij') && (await page.textContent('#eindeKaart')).includes('nog open tot en met'), 'na afloop: de kaart zegt tot wanneer de vakken nog open zijn');
    await page.click('label:has(input[name=plan][value=jaar])');
    const vandaag = await page.evaluate(() => datum(new Date()));
    ok((await page.textContent('#verderBedrag')).includes('De betaalde periode begint op ' + vandaag), 'na afloop: de betaalde periode begint vandaag (' + vandaag + ')');
    st.dicht = true; await page.reload(); await page.waitForSelector('#eindeKaart:not(.verborgen)');
    ok((await page.textContent('#eindeKaart')).includes('Oefenen staat nu uit') && (await page.textContent('#eindeKaart')).includes('bewaard'), 'toegang dicht: de kaart zegt dat oefenen uit staat en de voortgang bewaard is');
    ok(await page.evaluate(() => { melding('Failed to fetch', true); return [...document.querySelectorAll('.melding')].pop().textContent; }) === 'Geen verbinding met internet. Controleer de verbinding en probeer het opnieuw.', 'geen verbinding: een Nederlandse melding in plaats van "Failed to fetch"');
    st.dicht = false; const eind2 = new Date(Date.now() + 3 * 864e5).toISOString(); st.maand.tot = eind2; st.maandVerder = eind2;
    await page.reload(); await page.waitForSelector('#startKnop'); await page.click('label:has(input[name=plan][value=jaar])'); }
  await page.check('#vAkkoord'); await page.check('#vDirect'); await page.click('#startKnop');
  await page.waitForURL('https://www.mollie.com/**', { timeout: 10000 });
  ok(st.start && st.start.pakket === 'compleet' && st.start.plan === 'jaar', 'laatste week: naar iDEAL met Compleet per jaar');
} catch (e) { fouten++; console.log('✗ ' + e.message); }
// nieuwjaarsactie (Sander 30-12): elke gewone aanmelding krijgt de gratis maand, zonder code te zien
try {
  const ctx2 = await browser.newContext({ viewport: { width: 420, height: 900 } }), p2 = await ctx2.newPage();
  p2.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
  await p2.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{},toon:['rekenen','taal','topo','engels','lezen','compleet']${ACTIE}};` }));
  ACTIE = ",actie:{code:'NIEUWJAAR',tot:'2099-01-31',kop:'Nieuwjaarsactie: de eerste maand gratis',tekst:'Meld u aan en oefen een maand gratis.'}";
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1');
  ok(await p2.isVisible('#stapMaand') && await p2.isHidden('#kiesStap') && await p2.isHidden('#mdCode') && (await p2.inputValue('#mdCode')) === 'NIEUWJAAR', 'actie: gewone aanmelding toont de gratis maand, zonder codeveld');
  ok(await p2.isHidden('#mdLosVak'), 'actie zonder los vak: geen extra zin');
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1&pakket=rekenen&plan=jaar');
  ok(await p2.isVisible('#stapMaand') && (await p2.textContent('#mdLosVak')).includes('Daarna kiest u zelf: één vak, Compleet of niets'), 'actie via "Eén vak": de zin dat u eerst alle vakken probeert');
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1');
  ok((await p2.textContent('#stapMaand h2')) === 'Nieuwjaarsactie: de eerste maand gratis' && (await p2.textContent('#stapMaand h2 + p')).startsWith('Meld u aan'), 'actie: eigen kop en tekst');
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1&maand=vrienden');
  ok((await p2.inputValue('#mdCode')) === 'VRIENDEN' && await p2.isHidden('#mdCode'), 'actie: een eigen maandcode (VRIENDEN) blijft gewoon werken, zonder codeveld (code staat al in de link)');
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1&kopen=typen');
  ok(await p2.isHidden('#stapMaand'), 'actie: de typcursus kopen gaat gewoon door');
  ACTIE = ",actie:{code:'NIEUWJAAR',tot:'2020-01-31'}";
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1');
  ok(await p2.isHidden('#stapMaand') && await p2.isVisible('#kiesStap'), 'actie voorbij: de gewone aanmelding');
  await ctx2.close();
} catch (e) { fouten++; console.log('✗ ' + e.message); }
await browser.close();
console.log(`\nMaandcode op de site: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
