// Browsertest van het ouderportaal met een nagebootste Supabase (alle verzoeken onderschept).
// Nodig: python3 -m http.server 8766 --directory platform/site
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };

const SB = 'https://test.supabase.co';
const gebruiker = { id: '11111111-1111-1111-1111-111111111111', email: '', aud: 'authenticated', role: 'authenticated' };
const CODES = { accountcode: 'ABCD-EFGH-JKMN-PQRS', reservecode: 'TUVW-XYZ2-3456-789A' };
const st = { kinderen: [], abonnement: null, toegang: { ok: false }, proefMogelijk: true, verzoeken: [] };
const status = () => ({ ok: true, abonnement: st.abonnement, toegang: st.toegang, proefMogelijk: st.proefMogelijk, gratis: !!st.gratis, kinderen: st.kinderen.length, prijzen: { proef: { bedrag: '0.01', dagen: 7 }, pakketten: { rekenen: { maand: '3.95', jaar: '29.00' }, taal: { maand: '3.95', jaar: '29.00' }, combi: { maand: '5.95', jaar: '39.00' }, woordjes: { maand: '1.50', jaar: '12.00' }, engels: { maand: '3.95', jaar: '29.00' }, geschiedenis: { maand: '3.95', jaar: '29.00' }, topo: { maand: '3.95', jaar: '29.00' }, typen: { maand: '3.95', jaar: '29.00' }, natuur: { maand: '3.95', jaar: '29.00' }, burgerschap: { maand: '3.95', jaar: '29.00' }, compleet: { maand: '7.95', jaar: '49.00' } }, extra: { woordjes: { naam: 'Woordjes op Niveau', app: 'woordjes', maand: '1.50', jaar: '12.00' }, engels: { naam: 'Engels op Niveau', app: 'engels', maand: '3.95', jaar: '29.00' }, geschiedenis: { naam: 'Geschiedenis op Niveau', app: 'geschiedenis', maand: '3.95', jaar: '29.00' }, topo: { naam: 'Topo op Niveau', app: 'topo', maand: '3.95', jaar: '29.00' }, typen: { naam: 'Typen op Niveau', app: 'typen', maand: '3.95', jaar: '29.00' }, natuur: { naam: 'Natuur & Techniek op Niveau', app: 'natuur', maand: '3.95', jaar: '29.00' }, burgerschap: { naam: 'Burgerschap op Niveau', app: 'burgerschap', maand: '3.95', jaar: '29.00' } }, korting: [0, 0.2, 0.3, 0.4], aankopen: { typen: { naam: 'Typcursus Typen op Niveau', app: 'typen', bedrag: '39.00', maanden: 24 } } }, aankopen: st.aankopen || [], herroepenTot: st.herroepenTot, herroepen: st.herroepen || null, voorwaarden: '2026-12-01b' });

const browser = await chromium.launch();
const FOTO = process.env.FOTO;   // map voor screenshots (optioneel)
const page = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: FOTO ? 2 : 1 });
const foto = async (naam, sel) => { if (FOTO) await page.locator(sel).screenshot({ path: `${FOTO}/${naam}.png` }); };
page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
page.on('dialog', d => d.accept());
await page.route('https://www.mollie.com/**', r => r.fulfill({ contentType: 'text/html', body: 'Mollie' }));
await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{}};` }));
await page.route(SB + '/**', async r => {
  const u = new URL(r.request().url()), m = r.request().method(), body = r.request().postData();
  const json = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
  st.verzoeken.push(m + ' ' + u.pathname);
  const sessie = () => json({ access_token: 'h.' + Buffer.from(JSON.stringify({ sub: gebruiker.id, exp: 9999999999 })).toString('base64url') + '.s', token_type: 'bearer', expires_in: 3600, expires_at: 9999999999, refresh_token: 'r', user: gebruiker });
  if (u.pathname === '/auth/v1/otp') { st.otp = JSON.parse(body); return json({}); }
  if (u.pathname === '/auth/v1/verify') { gebruiker.email = 'ouder@voorbeeld.nl'; return sessie(); }
  if (u.pathname === '/auth/v1/token') { const b = JSON.parse(body); st.inlog = b; return b.password === CODES.accountcode.replace(/-/g, '') && /^o[0-9a-f]{40}@ouder\.op-niveau\.nl$/.test(b.email) ? (gebruiker.email = b.email, sessie()) : json({ error: 'invalid_grant', error_description: 'Invalid login credentials' }, 400); }
  if (u.pathname === '/auth/v1/logout') return r.fulfill({ status: 204 });
  if (u.pathname === '/functions/v1/ouder') {
    const d = JSON.parse(body);
    st.acties = (st.acties || []).concat(d.actie);
    if (d.actie === 'account_maken') { st.zonderInlog = !r.request().headers().authorization; return json(Object.assign({ ok: true }, CODES)); }
    if (d.actie === 'nieuwe_codes') return json(Object.assign({ ok: true }, CODES));
    if (d.actie === 'weekoverzicht') return json({ ok: true, kinderen: st.kinderen.map(k => ({ id: k.id, bijnaam: k.bijnaam, apps: [{ app: 'rekenen', cijfers: { opgaven: 40, goed: 30, pGoed: 75, perDag: [0, 10, 0, 5, 0, 10, 0], minuten: 25, dagen: 3, niveau: 6, gehaald: [] } }] })) });
    // weken zoals de server ze geeft: maandag (NL) met niveau uit kind_week en opgaven/goed uit leer_events
    const weekRijen = () => Array.from({ length: 6 }, (_, i) => { const t = new Date(new Date(Date.now() - (5 - i) * 7 * 864e5).toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' })); t.setDate(t.getDate() - (t.getDay() + 6) % 7);
      return { w: `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, opg: 20 + 10 * i, goed: 15 + 7 * i, ...(i >= 4 ? { n: i === 4 ? 5 : 6, p: 40 } : {}) }; });
    if (d.actie === 'resultaten') return json({ ok: true, tot: Date.now(), kinderen: st.kinderen.map(k => ({ id: k.id, bijnaam: k.bijnaam, groep: k.groep, slim: { totaal: 12, week: 4 }, apps: [
      { app: 'rekenen', week: { opgaven: 40, goed: 30, pGoed: 75, perDag: [0, 10, 0, 5, 0, 10, 0], minuten: 25, minutenMaand: 90, dagen: 3, niveau: 6, gehaald: [] }, niveau: 6, start: 5, gehaald: [6], groei: { van: 60, naar: 78 },
        dossier: { p: 40, d: [85, 62, 41, 0], h: 6 }, slim: { totaal: 8, week: 3 }, opgaven30: 160, pGoed30: 70, instapWacht: 0, instapVrij: false, weken: weekRijen(),
        fouten: { n: 24, type: [['Zelf doen', 12], ['Kies het goede antwoord', 8], ['Tik op de getallenlijn', 4]], domein: [['G', 6], ['M', 14], ['V', 4]], denk: [['Tellers en noemers optellen', 5]], zeker: 9, twijfel: 15, rm: 2 } },
      { app: 'taal', week: { opgaven: 0, goed: 0, pGoed: null, perDag: [0, 0, 0, 0, 0, 0, 0], minuten: 0, dagen: 0, niveau: 4, gehaald: [] }, niveau: 4, start: null, gehaald: [], groei: null,
        dossier: { p: 37, d: [40, 30, 40, 38], h: 2 }, slim: { totaal: 0, week: 0 }, opgaven30: 30, pGoed30: 65, instapWacht: 0, instapVrij: true, fouten: { n: 3, type: [], domein: [], denk: [], zeker: 1, twijfel: 2, rm: null } },
      { app: 'economie', week: { opgaven: 5, goed: 5, pGoed: 100, perDag: [0, 0, 0, 0, 0, 0, 5], minuten: 5, dagen: 1, gehaald: [] }, niveau: 2, start: null, gehaald: [], groei: null, dossier: null, slim: { totaal: 0, week: 0 }, opgaven30: 5, pGoed30: null, fouten: { n: 0, type: [], domein: [], denk: [], zeker: 0, twijfel: 0, rm: null } }] })) });
    if (d.actie === 'status') return json(status());
    if (d.actie === 'export') return json({ ok: true, export: { gemaakt: new Date().toISOString(), account: { aangemaakt: '2026-12-04', voorwaarden_akkoord: '2026-12-04', proef_gebruikt: true, mollie_klant: 'cst_test' }, abonnement: st.abonnement, betalingen: [{ bedrag: '0.01', status: 'paid', aangemaakt: '2026-12-04', betaald_op: '2026-12-04' }], kinderen: st.kinderen.map(k => ({ ...k, voortgang: [{ app: 'rekenen', bijgewerkt: '2026-12-04' }], apparaten: [], aantal_antwoorden: 12 })) } });
    if (d.actie === 'kopen') { st.koop = d; return json({ ok: true, betaalUrl: 'https://www.mollie.com/checkout/koop' }); }
    if (d.actie === 'start') { st.start = d; return json({ ok: true, betaalUrl: 'https://www.mollie.com/checkout/test' }); }
    if (d.actie === 'koppellinks') { st.links = (st.links || 0) + 1; return json({ ok: true, verloopt: Date.now() + 6048e5, kinderen: st.kinderen.filter(k => !d.kind || k.id === d.kind).map(k => ({ id: k.id, bijnaam: k.bijnaam, groep: k.groep, links: [{ app: 'rekenen', code: 'ABCD-EFGH', link: 'https://rekenenopniveau.nl?koppel=ABCD-EFGH' }, { app: 'taal', code: 'JKMN-PQRS', link: 'https://taal-op-niveau.nl?koppel=JKMN-PQRS' }], code: 'ALLE-VAKN' })) }); }
    if (d.actie === 'koppelcode') return json({ ok: true, code: 'ABCD-EFGH', link: 'https://rekenenopniveau.nl/?koppel=ABCD-EFGH', verloopt: st.koppelVerloopt || Date.now() + 9e5 });
    if (d.actie === 'kind_toevoegen') { const k = { id: 'k' + st.kinderen.length, bijnaam: d.bijnaam, groep: d.groep, aangemaakt: new Date().toISOString() }; st.kinderen.push(k); return json({ ok: true, kind: k }); }
    if (d.actie === 'extra') { st.extraVerzoek = d; st.abonnement.extra = d.aan ? [...new Set((st.abonnement.extra || []).concat(d.module))].sort() : (st.abonnement.extra || []).filter(x => x !== d.module); return json({ ok: true, abonnement: { extra: st.abonnement.extra }, prijs: '1.00' }); }
    if (d.actie === 'apps') { st.appsVerzoek = d; const r = d.apps.includes('rekenen'), t = d.apps.includes('taal'); st.abonnement.pakket = r && t && d.apps.includes('topo') ? 'compleet' : r && t ? 'combi' : r ? 'rekenen' : t ? 'taal' : d.apps[0]; st.abonnement.extra = st.abonnement.pakket === 'compleet' ? [] : d.apps.filter(a => !['rekenen', 'taal'].includes(a) || (st.abonnement.pakket !== 'combi' && a !== st.abonnement.pakket)).filter(a => a !== st.abonnement.pakket).sort(); return json({ ok: true, abonnement: { wijziging: null, betaald_tot: st.abonnement.betaald_tot }, prijs: '1.00' }); }
    if (d.actie === 'termijn') { st.termijnVerzoek = d; st.abonnement.plan = d.plan; return json({ ok: true, abonnement: { plan: d.plan, wijziging: null, betaald_tot: st.abonnement.betaald_tot }, prijs: d.plan === 'jaar' ? '63.00' : '7.20' }); }
    if (d.actie === 'herroepen') { st.herroepen = { op: new Date().toISOString(), terugbetaald: '0.01' }; st.abonnement.status = 'beeindigd'; st.toegang = { ok: false }; delete st.herroepenTot; return json({ ok: true, terugbetaald: '0.01' }); }
    if (d.actie === 'opzeggen') { st.abonnement.status = 'opgezegd'; return json({ ok: true }); }
    return json({ ok: false, fout: 'onbekend' }, 400);
  }
  if (u.pathname === '/rest/v1/kinderen') {
    if (m === 'GET') return json(st.kinderen);
    if (m === 'POST') { st.rechtstreeks = true; return json({ message: 'permission denied' }, 403); }
    if (m === 'PATCH') { const id = (u.searchParams.get('id') || '').replace(/^eq\./, ''), k = st.kinderen.find(x => x.id === id), d = JSON.parse(body || '{}');
      if (!k || Object.keys(d).some(x => !['bijnaam', 'groep', 'leessteun', 'rekensteun', 'spreken'].includes(x))) return json({ message: 'permission denied' }, 403); Object.assign(k, d); st.steunGezet = d; return json([]); }
  }
  if (u.pathname === '/rest/v1/voortgang') return json([{ kind_id: 'k0', app: 'rekenen', staat: { niv: 6, aantal: 120, week: { '2026-W48': 1800 } }, bijgewerkt: new Date().toISOString() },
    { kind_id: 'k0', app: 'taal', staat: { niv: 4, aantal: 30, week: { '2026-W48': 600 } }, vak: { n: 4, p: 37, d: [40, 30, 40, 38], od: 9 }, bijgewerkt: new Date().toISOString() },
    ...(st.woordjesVoortgang ? [{ kind_id: 'k0', app: 'woordjes', staat: { lijsten: { l1: { naam: 'Kapitel 3' }, l2: { naam: 'oud', weg: true } }, week: { '2026-W48': { aantal: 3 }, '2026-W49': { aantal: 12, goed: 10 } }, proef: [{ eid: 'p1', cijfer: 7.5 }, { eid: 'p2', cijfer: 8.9 }] }, bijgewerkt: new Date().toISOString() }] : [])]);
  if (u.pathname === '/rest/v1/apparaten') return json(st.apparaten || []);
  return json({ message: 'niet nagebootst' }, 404);
});
const kindErbij = async (naam, groep) => { await page.click('#kindNieuwKnop'); await page.fill('#kNaam', naam); await page.selectOption('#kGroep', groep); await page.click('#fKind button[type=submit]'); await page.waitForSelector('text=' + naam); };
try {
  // van de prijzenpagina: Alleen Taal, per jaar
  await page.goto('http://127.0.0.1:8766/account.html?aanmelden=1&pakket=taal&plan=jaar');
  ok((await page.textContent('#inlogKop')) === 'Aanmelden' && (await page.textContent('#gekozen')).includes('Alleen Taal, per jaar'), 'aanmelden toont uitleg en de gekozen keuze');
  ok(await page.isChecked('input[name=kPakket][value=taal]') && await page.isChecked('input[name=kPlan][value=jaar]'), 'aanmelden: keuze van de prijzenpagina staat aangevinkt');
  const overzicht = async () => (await page.textContent('.overzicht')).replace(/\s+/g, ' ');
  ok((await overzicht()).includes('Alleen Taal, per jaar, 1 kind') && (await overzicht()).includes('€29 per jaar'), 'aanmelden: overzicht van wat u afneemt (€29 per jaar)');
  await page.click('label:has(input[name=kN][value="2"])');
  ok((await overzicht()).includes('2 kinderen') && (await overzicht()).includes('€52,20 per jaar') && /n=2/.test(page.url()), 'aanmelden: 2 kinderen met gezinskorting €52,20 per jaar');
  await page.click('label:has(input[name=kN][value="1"])');
  await page.check('input[name=kExtra][value=woordjes]');
  ok((await overzicht()).includes('Alleen Taal + Woordjes, per jaar, 1 kind') && (await overzicht()).includes('€41 per jaar') && /extra=woordjes/.test(page.url()), 'aanmelden: Woordjes erbij, €29 + €12 = €41 per jaar');
  await page.click('label:has(input[name=kPakket][value=woordjes])');
  ok(await page.isHidden('#kExtraRij') && await page.isVisible('#kExtraRijEngels') && (await overzicht()).includes('Alleen Woordjes, per jaar, 1 kind') && (await overzicht()).includes('€12 per jaar'), 'aanmelden: Alleen Woordjes €12 per jaar, zonder "erbij"');
  await page.click('label:has(input[name=kPakket][value=engels])');
  ok(await page.isHidden('#kExtraRijEngels') && (await overzicht()).includes('Alleen Engels + Woordjes, per jaar, 1 kind') && (await overzicht()).includes('€41 per jaar'), 'aanmelden: Alleen Engels (€29) + Woordjes (€12), zonder "Engels erbij"');
  await page.click('label:has(input[name=kPakket][value=compleet])');
  ok(await page.isChecked('input[name=kPlan][value=jaar]') && (await page.textContent('[data-prijs=compleet]')).includes('€49') && (await overzicht()).includes('Compleet (alle vakken), per jaar'), 'aanmelden: Compleet zet per jaar aan, €49 per jaar');
  await page.click('label:has(input[name=kPlan][value=maand])');
  ok(await page.isChecked('input[name=kPlan][value=maand]') && (await overzicht()).includes('€7,95 per maand'), 'aanmelden: Compleet kan ook per maand, €7,95');
  await page.click('label:has(input[name=kPlan][value=jaar])');
  await page.click('label:has(input[name=kPakket][value=taal])');
  await page.uncheck('input[name=kExtra][value=woordjes]'); await page.check('input[name=kExtra][value=engels]');
  ok((await overzicht()).includes('Alleen Taal + Engels, per jaar, 1 kind') && (await overzicht()).includes('€39 per jaar') && /extra=engels/.test(page.url()), 'aanmelden: Engels erbij telt mee in de staffel: 2 apps €39 per jaar');
  await page.uncheck('input[name=kExtra][value=engels]'); await page.check('input[name=kExtra][value=woordjes]');
  ok(await page.isHidden('#email') && !(await page.textContent('#aanmeldUitleg')).includes('e-mailadres in'), 'aanmelden vraagt geen e-mailadres');
  // "Typcursus kopen" (prijzenpagina, Typen-app) zonder account: meteen naar alleen de typcursus
  await page.goto('http://127.0.0.1:8766/account.html?kopen=typen'); await page.waitForSelector('#stapTypen:not(.verborgen)');
  ok(/aanmelden=1/.test(page.url()), 'typcursus kopen zonder account: door naar aanmelden voor alleen de typcursus');
  // alleen de typcursus: eigen korte stap, geen abonnement
  await page.goto('http://127.0.0.1:8766/account.html?aanmelden=1&kopen=typen'); await page.waitForSelector('#stapTypen:not(.verborgen)');
  ok(await page.isHidden('#kiesStap') && (await page.textContent('#stapTypen')).includes('€39 eenmalig') && (await page.$$('#tGroep option')).length > 5, 'alleen typcursus: eigen stap met bijnaam en groep');
  await page.fill('#tBijnaam', 'Vos'); await page.selectOption('#tGroep', 'groep 6'); await page.click('#typenKnop'); await page.waitForSelector('.veldmelding:has-text("vinkje")');
  ok(!(st.acties || []).includes('account_maken'), 'alleen typcursus: zonder vinkjes geen account');
  // stap 1: per kind een bijnaam en groep
  await page.goto('http://127.0.0.1:8766/account.html?aanmelden=1&pakket=taal&plan=jaar&n=3'); await page.waitForSelector('#kindRijen .kindrij');
  ok((await page.$$('#kindRijen .kindrij')).length === 3, 'n=3 uit het adres: drie rijen');
  await page.goto('http://127.0.0.1:8766/account.html?aanmelden=1&pakket=taal&plan=jaar&n=1&extra=woordjes'); await page.waitForSelector('#kindRijen .kindrij');
  await page.click('#naarUitleg'); await page.waitForSelector('.veldmelding');
  ok((await page.textContent('.veldmelding')).includes('bijnaam') && await page.isHidden('#stapBetalen') && await page.$('.kBijnaam.veldfout'), 'zonder bijnaam niet verder, melding bij het veld');
  await page.click('input[name=kN][value="2"] + span');
  ok((await page.$$('#kindRijen .kindrij')).length === 2, 'twee kinderen: twee rijen voor bijnaam en groep');
  const rij = await page.$$('#kindRijen .kindrij');
  await (await rij[0].$('.kBijnaam')).fill('Mila'); await (await rij[0].$('.kGroepKeuze')).selectOption('groep 5');
  await (await rij[1].$('.kBijnaam')).fill('mila'); await (await rij[1].$('.kGroepKeuze')).selectOption('groep 3');
  await page.click('#naarUitleg'); await page.waitForSelector('.veldmelding:has-text("eigen bijnaam")');
  ok(true, 'twee keer dezelfde bijnaam: melding');
  await (await rij[1].$('.kBijnaam')).fill('Tim');
  await page.click('#naarUitleg'); await page.waitForSelector('#stapBetalen:not(.verborgen)');
  const uitleg = await page.textContent('#stapBetalen');
  ok(uitleg.includes('Geen e-mailadres') && uitleg.includes('bankrekening') && uitleg.includes('€0,01') && uitleg.includes('één keer per bankrekening') && uitleg.includes('Mila, Tim'), 'stap 2: uitleg zonder e-mail, €0,01, waarschuwing gratis week, samenvatting');
  ok(await page.isHidden('#kiesStap'), 'stap 1 is weg in stap 2');
  // stap 2: zonder vinkjes niet betalen
  await page.click('#betaalKnop'); await page.waitForSelector('.veldmelding:has-text("vinkje")');
  ok(!(st.acties || []).includes('account_maken'), 'zonder vinkjes geen account en geen betaling');
  await page.check('#bAkkoord'); await page.check('#bDirect');
  // eerst de codes bewaren, dan pas naar iDEAL (na het betalen kan de ouder in een andere browser terugkomen)
  await page.click('#betaalKnop'); await page.waitForSelector('#codesKaart:not(.verborgen)');
  ok((await page.textContent('#cKop')).includes('Bewaar eerst') && (await page.textContent('#codesKaart')).includes('andere browser') && (await page.textContent('#cAccount')) === CODES.accountcode && !st.start && await page.isHidden('#inlog'), 'vóór iDEAL: eerst de codes bewaren, nog geen betaling gestart');
  await foto('codes-1-voor-ideal', '#codesKaart');
  ok(await page.isDisabled('#cVerder') && (await page.textContent('#cVerder')).includes('iDEAL') && (await page.textContent('#cBestand')).includes('Download'), 'downloadknop; pas naar iDEAL als de codes bewaard zijn');
  await page.check('#cBewaard');
  await Promise.all([page.waitForURL(/mollie\.com/), page.click('#cVerder')]);
  ok(st.zonderInlog && st.inlog && st.inlog.password === 'ABCDEFGHJKMNPQRS' && !/@voorbeeld/.test(st.inlog.email), 'account gemaakt en ingelogd met de accountcode (geen e-mailadres)');
  ok(st.kinderen.length === 2 && st.kinderen[0].bijnaam === 'Mila' && st.kinderen[1].groep === 'groep 3' && !st.rechtstreeks, 'kinderen toegevoegd via de server');
  ok(st.start && JSON.stringify(st.start.extra) === '["woordjes"]' && st.start.plan === 'jaar' && st.start.pakket === 'taal' && st.start.akkoord === '2026-12-01b' && st.start.directStarten === true && !('bedrag' in st.start), 'start: pakket, plan, extra en akkoord (geen bedrag)');
  // iDEAL nog niet gedaan: geen voorbeeldvakken bij het kind (leek alsof Rekenen en Taal al gekozen waren)
  await page.goto('http://127.0.0.1:8766/account.html'); await page.waitForSelector('#kinderen .kaart');
  const zonderAbo = await page.$$eval('#kinderen > .kaart', l => l.map(x => x.textContent));
  const tim = zonderAbo.find(t => t.includes('Tim')) || '';
  ok(tim.includes('Nog geen vakken open') && !tim.includes('Rekenen op Niveau:') && !tim.includes('Taal op Niveau:') && zonderAbo.some(t => t.includes('Mila') && t.includes('Rekenen op Niveau:')), 'zonder abonnement: geen voorbeeldvakken (wel vakken waarin al geoefend is)');
  await foto('kind-zonder-abonnement', '#kinderen > .kaart:has-text("Tim")');
  // stap 3: terug van Mollie: eerst de codes, dan per kind een koppellink
  st.abonnement = { pakket: 'combi', plan: 'jaar', status: 'proef', bedrag: '63.00', proef_eind: new Date(Date.now() + 7 * 864e5).toISOString(), betaald_tot: new Date(Date.now() + 7 * 864e5).toISOString() };
  st.toegang = { ok: true, status: 'proef' }; st.proefMogelijk = false;
  await page.goto('http://127.0.0.1:8766/account.html?betaling=terug');
  await page.waitForSelector('#koppelNu:not(.verborgen) .koppelblok');
  ok(await page.isHidden('#codesKaart'), 'terug van iDEAL: codes niet nog een keer, meteen koppelen');
  ok(await page.evaluate(() => !localStorage.getItem('opniveau-nieuw')), 'codes daarna niet meer in de browser');
  const lijst = await page.textContent('#koppelLijst');
  ok((await page.$$('#koppelLijst [data-deel], #koppelLijst [data-kopieer]')).length === 0 && (await page.$$('#koppelLijst .koppelcode')).length === 2 && lijst.includes('ALLE-VAKN') && lijst.includes('Laptop of computer'), 'per kind QR-code of koppelcode, geen link om te delen');
  ok((await page.$$('#koppelLijst .qr svg')).length === 2, 'per kind een QR-code');
  ok((await page.textContent('#koppelLijst')).includes('Op welk apparaat') && !(await page.textContent('#koppelLijst')).includes('camera van de iPad'), 'koppelen: eerst het apparaat kiezen, QR-tekst niet alleen voor de iPad');
  await page.click('#koppelLijst label:has(input.apparaatKies[value=android])');
  ok((await page.textContent('#koppelLijst .apparaatStappen')).includes('Toevoegen aan startscherm'), 'Android gekozen: stappen voor het startscherm');
  await page.click('#koppelLijst label:has(input.apparaatKies[value=ios])');
  ok((await page.textContent('#koppelLijst .apparaatStappen')).includes('Zet op beginscherm') && await page.evaluate(() => localStorage.getItem('opniveau-apparaat')) === 'ios', 'iPad gekozen: stappen voor het beginscherm, keuze onthouden');
  ok(!(await page.textContent('#koppelLijst .apparaatStappen')).includes('Meer dan één app'), 'iPad: geen verouderde stap per app (één QR koppelt alle vakken)');
  await page.click('#koppelLijst label:has(input.apparaatKies[value=dit])');
  const dit = await page.textContent('#koppelLijst .apparaatStappen');
  ok(dit.includes('op-niveau.nl/app') && dit.includes('Ik heb een koppelcode') && dit.includes('Zet op beginscherm') && (await page.textContent('#koppelLijst')).includes('Kies dan hierboven Dit apparaat'), 'Dit apparaat: beginscherm en dan koppelcode typen');
  await foto('koppelen-dit-apparaat', '#koppelNu');
  await page.click('#koppelLijst label:has(input.apparaatKies[value=ios])');
  await page.click('[data-link="k0"]'); await page.waitForSelector('.koppelHier[data-kind="k0"] .koppelblok');
  ok(true, 'bij het kind: knop "Koppel iPad of laptop" maakt een nieuwe link');
  // alles gekoppeld: geen koppelkaart meer; een app erbij (Topo): koppelkaart weer, met nieuwe links
  const ap = (k, a) => ({ id: k + a, kind_id: k, omschrijving: a, aangemaakt: new Date().toISOString(), laatst_gezien: null, ingetrokken: null });
  st.apparaten = ['k0', 'k1'].flatMap(k => [ap(k, 'Rekenen op Niveau'), ap(k, 'Taal op Niveau')]);
  await page.reload(); await page.waitForSelector('#kinderen .kaart');
  ok(await page.isHidden('#koppelNu'), 'alles gekoppeld: geen koppelkaart');
  // één kind gekoppeld, het andere nog niet: de koppelkaart blijft en noemt het kind (kwaliteitscontrole 31b)
  { const alle = st.apparaten; st.apparaten = alle.filter(a => a.kind_id === 'k0');
    await page.reload(); await page.waitForSelector('#koppelNu:not(.verborgen) .koppelook');
    ok((await page.textContent('#koppelNu .koppelook')).includes('Koppel ook het apparaat van Tim') && !(await page.textContent('#stapLijst')).includes('✓Apparaat'), 'tweede kind zonder apparaat: "Koppel ook het apparaat van Tim" en de stap is nog niet klaar');
    st.apparaten = alle; }
  const voor = st.links; st.abonnement.extra = ['topo'];
  await page.reload(); await page.waitForSelector('#koppelNu:not(.verborgen) .koppelblok');
  ok(st.links > voor, 'Topo erbij: koppelkaart terug met nieuwe links');
  st.apparaten = []; delete st.abonnement.extra; await page.reload(); await page.waitForSelector('#kinderen .kaart');
  // proefweek: opzeggen (week afmaken) groot bovenaan, herroepen kleiner eronder met uitleg
  st.herroepenTot = new Date(Date.now() + 14 * 864e5).toISOString(); await page.reload(); await page.waitForSelector('.stopkeuze #opzeggen');
  ok((await page.textContent('.stopkeuze')).includes('daarna niets betalen') && (await page.textContent('#abonnement')).includes('Overeenkomst herroepen'), 'proefweek: Opzeggen bovenaan, herroepen apart');
  ok(await page.isVisible('#herroepVak #herroepen') && (await page.textContent('#herroepVak')).includes('bedenktijd tot en met'), 'herroepknop zichtbaar zonder uitklappen, met einddatum bedenktijd (EU-herroepingsfunctie)');
  await foto('1-herroepknop', '#herroepVak'); await page.click('#herroepen'); await page.waitForSelector('dialog.vraag');
  ok((await page.textContent('dialog.vraag')).includes('stopt vandaag') && (await page.textContent('dialog.vraag')).includes('gratis week afmaken'), 'herroepen: bevestiging zegt dat het vandaag stopt en wijst op opzeggen');
  await page.click('#vraagNee'); ok(!(st.acties || []).includes('herroepen') && !(await page.$('dialog.vraag')), 'herroepen: "Nee, terug" doet niets');
  await page.click('#herroepen'); await page.waitForSelector('dialog.vraag'); await foto('2-bevestigen', 'dialog.vraag');
  ok(await page.isVisible('#vraagJa') && (await page.textContent('#vraagJa')).includes('Bevestig herroepen'), 'bevestigingsstap: knop "Bevestig herroepen"');
  await page.click('#vraagJa'); await page.waitForSelector('#herroepBewijs');
  await foto('3-ontvangstbewijs', '#herroepBewijs');
  const bw = await page.textContent('#herroepBewijs');
  ok((st.acties || []).includes('herroepen') && bw.includes('Bevestiging van herroepen') && bw.includes('€ 0,01') && /account …[A-Z2-9]{4}\b/.test(bw) && !bw.includes(CODES.accountcode) && /\d{1,2}:\d{2}/.test(bw) && await page.isVisible('#bewijsPrint'), 'na herroepen: ontvangstbewijs met tijd en bedrag, om af te drukken');
  // later terugkomen: het bewijs komt van de server en blijft staan; als bestand te bewaren
  await page.reload(); await page.waitForSelector('#herroepBewijs');
  const bw2 = await page.textContent('#herroepBewijs');
  ok(bw2.includes('€ 0,01') && bw2.includes('zolang uw account bestaat') && bw2.includes('verdwijnt'), 'na herladen: ontvangstbewijs staat er nog, met de zin over account wissen');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bewijsBestand')]);
  ok(dl.suggestedFilename() === 'op-niveau-herroepen.html', 'Bewaar als bestand: html-bestand met het bewijs');
  st.abonnement.status = 'proef'; st.toegang = { ok: true };
  delete st.herroepenTot;
  // nieuw abonnement na een herroeping: het oude bewijs staat ingeklapt
  await page.reload(); await page.waitForSelector('details#herroepBewijs');
  ok(!(await page.$eval('details#herroepBewijs', d => d.open)), 'nieuw abonnement: oud bewijs ingeklapt');
  delete st.herroepen; await page.reload(); await page.waitForSelector('#abonnement h2');
  // gegevens: leesbaar overzicht in plaats van een ruw bestand
  await page.click('summary:has-text("bekijk welke gegevens")'); await page.click('#export'); await page.waitForSelector('#gegevensOverzicht');
  ok((await page.textContent('#gegevensOverzicht')).includes('Mila') && (await page.textContent('#gegevensOverzicht')).includes('niet bewaard') && await page.isVisible('#gegevensPrint'), 'gegevens: leesbaar overzicht met pdf-knop');
  await page.waitForSelector('#abonnement .status.ok');
  await page.waitForSelector('#resultaten .rs-plan');
  { const t = await page.textContent('#resultaten');
    ok(t.includes('Deze week') && t.includes('Mila · groep 5Tim') && t.includes('30minuten, op 3 dagen') && t.includes('45opgaven78%goed') && t.includes('4xSlimme Start') && t.includes('12 keer in totaal'), 'resultaten: deze week met minuten, opgaven, % goed en Slimme Start');
    ok(t.includes('Uw ouderplan voor deze week') && t.includes('Meten en meetkunde bij Rekenen samen oefenen') && t.includes('Tellers en noemers optellen') && t.includes('Het ritme vasthouden') && t.includes('Let ook op: bij Rekenen komt een denkfout') && t.includes('Een compliment voor Rekenen'), 'resultaten: ouderplan bij de Slimme Start');
    ok(t.includes('Niveautoets gehaald, door naar niveau 6') && t.includes('Van 60% naar 78% goed') && t.includes('Getallen zit stevig'), 'resultaten: wat goed gaat, per vak');
    ok(t.includes('Meten en meetkunde: nog in opbouw (41%)') && t.includes('Thuis: Meet samen in huis') && t.includes('Nog geen oefenmoment deze week') && t.includes('niet als rapport of straf'), 'resultaten: aandachtspunten met tip, per vak, en geen rapport of straf');
    ok(t.includes('Diepere analyse van de fouten') && t.includes('Zelf doen') && t.includes('12 (50%)') && t.includes('Fout, maar Mila was zeker') && t.includes('Bij 2 van de 24 fouten was de rekenmachine gebruikt'), 'resultaten: foutenanalyse per soort vraag, zeker en rekenmachine');
    ok(t.includes('3 fouten in de laatste 30 dagen: te weinig voor een analyse'), 'resultaten: geen analyse bij te weinig fouten');
    ok(t.includes('Begonnen op') && t.includes('niveau 5, bij de instaptoets') && t.includes('3 deze week, 8 in totaal'), 'resultaten: per vak startniveau en Slimme Start');
    const tegels = await page.$$eval('#resultaten .rs-tegel', l => l.map(x => [x.className, x.querySelectorAll('.rs-ring').length, x.querySelectorAll('.rs-ring text').length]));
    ok(tegels.length === 2 && tegels[0][0].includes('rs-t-rekenen') && tegels[0][1] === 4 && tegels[0][2] === 3 && !tegels.some(x => x[0].includes('rust')), 'resultaten: alleen geoefende vakken krijgen een tegel met ringen zoals in de app');
    const nogNiet = await page.$eval('#resultaten .rs-nogniet', e => e.textContent).catch(() => '');
    ok(nogNiet.startsWith('Nog niet geoefend:') && nogNiet.includes('Engels') && nogNiet.includes('Typen') && !nogNiet.includes('Rekenen'), 'resultaten: niet-geoefende vakken staan op één regel');
    ok(!t.includes('Economie'), 'resultaten: een vak dat niet op het startscherm staat, krijgt geen tegel');
    ok((await page.$$('#resultaten .weekgrafiek rect')).length >= 3 && (await page.$$('#resultaten svg.rs-balk')).length >= 3, 'resultaten: staafjes per dag en balkjes in de analyse');
    { const volg = await page.$eval('#resultaten', r => [...r.children].map(x => x.className || x.tagName).join(' '));
      const lis = await page.$$eval('#resultaten .rs-plan li', l => l.map(x => x.textContent));
      ok(volg.indexOf('rs-plan') < volg.indexOf('rs-alle') && volg.indexOf('rs-alle') < volg.indexOf('rs-tegels') && lis[0].startsWith('Een compliment'), 'resultaten: eerst het plan met het compliment vooraan, dan de cijfers om open te tikken, dan de vakken');
      ok(!(await page.$eval('#rsAlle', d => d.open)), 'resultaten: de cijfers staan ingeklapt'); }
    await foto('resultaten-ingeklapt', '#resultatenKaart');
    await page.click('#rsAlle > summary');
    await page.click('#resultaten [data-rsper="jaar"]');
    ok(await page.$eval('#rsAlle', d => d.open), 'resultaten: de cijfers blijven open na een andere periode');
    ok((await page.$$('#resultaten svg.rs-lijn rect.rs-staaf')).length >= 6 && (await page.$$('#resultaten svg.rs-lijn polyline')).length === 1 && await page.$eval('#resultaten [data-rsper="jaar"]', b => b.getAttribute('aria-pressed')) === 'true', 'resultaten: jaar toont opgaven per week en de niveaulijn');
    await page.click('#resultaten [data-rsper="maand"]');
    ok((await page.$$('#resultaten svg.rs-lijn rect.rs-staaf')).length === 5, 'resultaten: maand toont 5 weken');
    ok(!(await page.$('#resultaten [style]')), 'resultaten: geen style-attributen (CSP)');
    ok(!(await page.$('#weekoverzicht')), 'het oude weekoverzicht is opgegaan in resultaten'); }
  await foto('resultaten', '#resultatenKaart');
  ok(!(await page.$('#weekmail')), 'geen weekmail meer');
  ok((await page.textContent('#abonnement')).includes('Rekenen + Taal · €63 per jaar voor 2 kinderen'), 'proef, pakket en gezinsprijs getoond');
  ok((await page.textContent('#kinderen')).includes('niveau 6 · 120 opgaven · 30 min.'), 'voortgang samengevat');
  ok((await page.textContent('#kinderen')).includes('niveau 4, 37% op weg naar niveau 5 · 9 oefendagen · 10 min.'), 'leerlingdossier: niveau, procent op weg en oefendagen per vak');
  ok(await page.evaluate(() => JSON.stringify(dossierX('natuur', { niv: 5, lg: 7, pj: 1 })) === JSON.stringify(['7 gelezen teksten', '1 proefje gedaan']) && dossierX('rekenen', { lg: 3 }).length === 0), 'leerlingdossier: N&T gelezen teksten en proefjes, alleen bekende getallen');
  { // dyslexiemodus en dyscalculiemodus per kind
    const blok = await page.textContent('#kinderen details.steun');
    ok(blok.includes('Dyslexiemodus') && blok.includes('Dyscalculiemodus') && blok.includes('landelijke richtlijnen') && blok.includes('Een verklaring is niet nodig'), 'steun: vinkjes met wat er aangaat en de uitleg');
    await page.click('#kinderen details.steun summary');
    await page.check('#kinderen input[data-steun=leessteun]');
    await page.waitForSelector('text=Dyslexiemodus staat aan');
    ok(st.steunGezet && st.steunGezet.leessteun === true && Object.keys(st.steunGezet).length === 1, 'steun: alleen het vinkje wordt opgeslagen');
    await page.uncheck('#kinderen input[data-steun=leessteun]'); await page.waitForSelector('text=Dyslexiemodus staat uit'); }
  { // hardop spreken bij Engels: alleen als Engels open is, standaard uit, alleen het vinkje naar de server
    ok(!(await page.$('#kinderen input[data-steun=spreken]')), 'spreken: geen schakelaar zonder Engels');
    const was = st.abonnement.pakket; st.abonnement.pakket = 'compleet'; st.steunGezet = null;
    await page.reload(); await page.waitForSelector('#kinderen input[data-steun=spreken]');
    const tekst = await page.textContent('#kinderen .kaart');
    ok(tekst.includes('Hardop spreken bij Engels') && tekst.includes('Google of Apple') && !(await page.isChecked('#kinderen input[data-steun=spreken]')), 'spreken: schakelaar bij Engels met uitleg, standaard uit');
    await page.check('#kinderen input[data-steun=spreken]'); await page.waitForSelector('text=Hardop spreken bij Engels staat aan');
    ok(st.steunGezet && st.steunGezet.spreken === true && Object.keys(st.steunGezet).length === 1, 'spreken: alleen dit vinkje wordt opgeslagen');
    await foto('spreken-engels', '#kinderen > .kaart >> nth=0');
    await page.uncheck('#kinderen input[data-steun=spreken]'); await page.waitForSelector('text=Hardop spreken bij Engels staat uit');
    st.abonnement.pakket = was; await page.reload(); await page.waitForSelector('#kinderen .kaart'); }
  st.kinderen.push({ id: 'k9', bijnaam: '<img src=x onerror=alert(1)>', groep: 'groep 3' });
  await page.reload(); await page.waitForSelector('text=Mila');
  ok(!(await page.$('#kinderen img')), 'naam wordt niet als HTML uitgevoerd');
  const breed = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  ok(!breed, 'geen horizontaal scrollen op de telefoon');
  // Woordjes erbij nemen bij een lopend abonnement
  ok(!(await page.$('[data-app="woordjes"]')), 'zonder Woordjes geen koppelknop voor Woordjes');
const naStatus = () => page.waitForResponse(r => r.url().includes('/functions/v1/ouder') && (r.request().postData() || '').includes('"status"'));
  await page.click('summary:has-text("Ander pakket")');
  ok(await page.isDisabled('#appsOpslaan') && await page.isChecked('.wKeuze[value=oud]'), 'niets veranderd: huidig pakket (Rekenen + Taal) aangevinkt, opslaan staat uit');
  st.woordjesVoortgang = true;
  await page.check('.wKeuze[value=compleet]');
  ok((await page.textContent('#wijzigPrijs')).includes('Compleet (alle vakken), €122,50 per jaar (nu €97,50)'), 'naar Compleet voor 3 kinderen: €122,50 per jaar (kreeg ' + (await page.textContent('#wijzigPrijs')) + ')');
  await Promise.all([naStatus(), page.click('#appsOpslaan')]); await page.waitForSelector('#abonnement .rij b:has-text("Compleet")');
  ok(st.appsVerzoek && ['rekenen', 'taal', 'topo', 'engels', 'lezen', 'typen', 'woordjes'].every(a => st.appsVerzoek.apps.includes(a)), 'Compleet: alle vakken naar de server (' + (st.appsVerzoek && st.appsVerzoek.apps) + ')');
  ok((await page.textContent('#abonnement')).includes('Compleet (alle vakken)'), 'abonnement toont Compleet (alle vakken)');
  ok((await page.textContent('#kinderen')).includes('Woordjes op Niveau'), 'alle vakken staan bij het kind (koppelen met de koppellink)');
  ok((await page.textContent('#kinderen')).includes('1 woordenlijst · 12 woordjes geoefend in de laatste week · laatste proefoverhoring 8,9'), 'voortgang Woordjes samengevat');
  await page.click('summary:has-text("Ander pakket")'); await page.check('.wKeuze[value=taal]');
  ok((await page.textContent('#wijzigPrijs')).includes('Taal, '), 'alleen Taal: nieuwe prijs getoond');
  await Promise.all([naStatus(), page.click('#appsOpslaan')]); await page.waitForSelector('#abonnement .rij b:text-is("Taal")');
  ok(st.appsVerzoek.apps.join() === 'taal' && !(await page.$('[data-koppel="k0"][data-app="woordjes"]')), 'naar één vak: alleen Taal');
  await page.click('summary:has-text("Ander pakket")');
  ok(await page.isDisabled('#appsOpslaan') && await page.isChecked('.wKeuze[value=taal]'), 'alleen Taal aangevinkt, niets veranderd');
  // afschrijving onderweg (Sander 15-12): wijzigen staat dicht, maar naar Compleet kan wel
  { const bewaar = JSON.parse(JSON.stringify(st.abonnement));
    st.abonnement = Object.assign({}, bewaar, { pakket: 'taal', extra: [], plan: 'maand', status: 'actief', bedrag: '3.95', betaald_tot: new Date().toISOString(), wijziging: null });
    await page.reload(); await page.waitForSelector('#abonnement .rij');
    const tk = await page.textContent('#abonnement');
    ok(tk.includes('is onderweg') && tk.includes('Naar Compleet kan wel meteen') && !(await page.$('#appsOpslaan')) && !(await page.$('#termijnKnop')), 'onderweg: alleen de knop naar Compleet, geen andere wijzigingen');
    await Promise.all([naStatus(), page.click('#naarCompleet')]); await page.waitForSelector('#abonnement .rij b:has-text("Compleet")');
    ok(['rekenen', 'taal', 'topo'].every(a => st.appsVerzoek.apps.includes(a)), 'onderweg naar Compleet: alle vakken naar de server');
    ok(!(await page.$('#naarCompleet')), 'al Compleet: geen knop meer');
    st.abonnement = bewaar; await page.reload(); await page.waitForSelector('#abonnement .rij'); }
  // overstappen naar maand

  await page.click('summary:has-text("Overstappen naar maandbetaling")'); await page.click('#termijnKnop');
  await page.waitForSelector('summary:has-text("Overstappen naar jaarbetaling")');
  ok(st.termijnVerzoek && st.termijnVerzoek.plan === 'maand', 'overstappen naar per maand: verzoek naar de server');
  await page.click('summary:has-text("Overstappen naar jaarbetaling")');
  ok((await page.textContent('#abonnement')).includes('na de bedenktijd van 14 dagen krijgt u het eerste jaar niet terug'), 'uitleg jaarbetaling');
  await page.click('#termijnKnop'); await page.waitForSelector('summary:has-text("Overstappen naar maandbetaling")');
  ok(st.termijnVerzoek.plan === 'jaar', 'terug naar per jaar');
  await page.click('.stopkeuze #opzeggen'); await page.waitForSelector('dialog.vraag');
  ok((await page.textContent('dialog.vraag')).includes('oefenen gewoon door tot en met') && (await page.textContent('dialog.vraag')).includes('U betaalt niets'), 'opzeggen in de proefweek: bevestiging in gewone taal, met tot wanneer');
  await page.click('#vraagJa');
  await page.waitForSelector('text=U heeft opgezegd');
  ok(true, 'opzeggen werkt');
  // typcursus los kopen (eenmalig €39), met afstand van de bedenktijd
  await page.goto('http://127.0.0.1:8766/account.html?kopen=typen'); await page.waitForSelector('#kopenKnop');
  ok(page.url().includes('kopen=typen'), 'typcursus: adres met ?kopen=typen blijft staan (niet overschreven door de aanmeldkeuze)');
  ok((await page.textContent('#typcursus')).includes('€39'), 'typcursus: prijs €39 zichtbaar');
  await page.click('#kopenKnop'); await page.waitForSelector('.melding.fout');
  ok(!st.koop, 'typcursus: zonder vinkjes niet kopen');
  await page.check('#tAkkoord'); await page.check('#tAfstand');
  await Promise.all([page.waitForURL('https://www.mollie.com/**'), page.click('#kopenKnop')]);
  ok(st.koop && st.koop.product === 'typen' && st.koop.afstand === true && st.koop.akkoord === '2026-12-01b', 'typcursus: kopen met akkoord en afstand, naar iDEAL');
  st.aankopen = [{ product: 'typen', app: 'typen', gekocht: new Date().toISOString(), tot: new Date(Date.now() + 730 * 864e5).toISOString() }];
  await page.goto('http://127.0.0.1:8766/account.html?betaling=terug'); await page.waitForSelector('#typcursus .status.ok');
  await page.waitForSelector('.melding:has-text("typcursus staat klaar")', { timeout: 8000 }).catch(() => {});
  ok(await page.isVisible('.melding:has-text("typcursus staat klaar")'), 'typcursus: na terugkomen van iDEAL de melding dat de cursus klaarstaat');
  ok((await page.textContent('#typcursus')).includes('afgezien') || (await page.textContent('#typcursus')).includes('zag daarmee af'), 'typcursus: gekocht, afstand bedenktijd bevestigd');
  ok(await page.isVisible('#kinderen button[data-link]') && (await page.textContent('#kinderen')).includes('Typen op Niveau'), 'typcursus: Typen bij het kind, met de knop Koppel iPad of laptop');
  st.aankopen = [];
  // opnieuw inloggen met de accountcode, en een verkeerde code
  await page.click('#uitlog'); await page.waitForSelector('#inlog:not(.verborgen)');
  await page.goto('http://127.0.0.1:8766/account.html'); await page.waitForSelector('#fAccount:not(.verborgen)');
  // codeveld: streepjes en hoofdletters vanzelf, plakken met tekst eromheen werkt ook
  await page.fill('#acode', ''); await page.type('#acode', 'abcdefghjkmnpqrs');
  ok(await page.inputValue('#acode') === 'ABCD-EFGH-JKMN-PQRS', 'accountcode typen: streepjes en hoofdletters vanzelf');
  await page.fill('#acode', ''); await page.type('#acode', 'abcd');
  ok(await page.inputValue('#acode') === 'ABCD-', 'na 4 tekens staat het streepje er al');
  await page.press('#acode', 'Backspace'); await page.press('#acode', 'Backspace');
  ok(await page.inputValue('#acode') === 'ABC', 'wissen werkt gewoon');
  await page.fill('#acode', 'Accountcode (om in te loggen): abcd-efgh-jkmn-pqrs');
  ok(await page.inputValue('#acode') === 'ABCD-EFGH-JKMN-PQRS', 'hele regel geplakt: alleen de code blijft staan');
  await page.fill('#acode', 'abcd efgh jkmn pqrx'); await page.click('#fAccount button[type=submit]'); await page.waitForSelector('.melding.fout');
  ok((await page.textContent('.melding.fout')).includes('klopt niet'), 'verkeerde accountcode geweigerd');
  await page.fill('#acode', 'abcd efgh jkmn pqrs'); await page.click('#fAccount button[type=submit]'); await page.waitForSelector('#portaal:not(.verborgen)');
  ok(true, 'inloggen met de accountcode (kleine letters en spaties mogen)');
  // oud account met e-mailadres: na inloggen meteen overstappen op een accountcode
  await page.click('#uitlog'); await page.waitForSelector('#inlog:not(.verborgen)');
  await page.goto('http://127.0.0.1:8766/account.html'); await page.waitForSelector('#fAccount:not(.verborgen)');
  ok(await page.isHidden('#oudInlog'), 'oude e-mailinlog niet zichtbaar voor nieuwe ouders');
  await page.goto('http://127.0.0.1:8766/account.html?oud=1'); await page.waitForSelector('#oudInlog:not(.verborgen)');
  await page.click('#oudInlog summary'); await page.fill('#email', 'ouder@voorbeeld.nl'); await page.click('#fMail button[type=submit]');
  await page.waitForSelector('#fCode:not(.verborgen)');
  ok(st.otp && st.otp.create_user === false, 'oud account: geen nieuw account met een e-mailadres');
  st.acties = []; await page.fill('#otp', '123456'); await page.click('#fCode button[type=submit]');
  await page.waitForSelector('#codesKaart:not(.verborgen)');
  ok(st.acties.includes('nieuwe_codes') && await page.isHidden('#portaal'), 'oud account: eerst overstappen op een accountcode');
  await page.check('#cBewaard'); await page.click('#cVerder'); await page.waitForSelector('#portaal:not(.verborgen)');
  ok(/@ouder\.op-niveau\.nl$/.test(gebruiker.email), 'daarna ingelogd met de nieuwe accountcode');
  // codes nog niet bewaard en de pagina ververst (keuring 31, 1-1-2027): de codes komen terug tot het vinkje, ook zonder ?betaling=terug
  await page.evaluate(c => localStorage.setItem('opniveau-nieuw', JSON.stringify(c)), CODES);
  await page.goto('http://127.0.0.1:8766/account.html'); await page.waitForSelector('#codesKaart:not(.verborgen)');
  ok((await page.textContent('#cAccount')) === CODES.accountcode && await page.isHidden('#portaal'), 'na verversen: de codes staan weer in beeld');
  await page.check('#cBewaard'); await page.click('#cVerder'); await page.waitForSelector('#portaal:not(.verborgen)');
  ok(await page.evaluate(() => !localStorage.getItem('opniveau-nieuw')), 'na het vinkje: de codes zijn weg uit de browser');
  ok((await page.textContent('#codesKaart')).includes('Hebt u nog niets betaald') && (await page.textContent('#fHerstel')).includes('Hebt u nog niets betaald'), 'codes kwijt: eerlijk over de gratis maand (geen betaling om op te zoeken)');
  // reviewkaartje: alleen een betalende ouder met een apparaat dat 14+ dagen gekoppeld is, alleen winkels met een adres, één keer
  await page.route('**/js/sociaal.js*', r => r.fulfill({ contentType: 'text/javascript', body: "var OP_NIVEAU_SOCIAAL = []; var OP_NIVEAU_WINKELS = { ios: '', android: 'https://play.google.com/store/apps/details?id=nl.opniveau.app' };" }));
  const oudAp = { id: 'oud', kind_id: 'k0', omschrijving: 'Rekenen op Niveau', aangemaakt: new Date(Date.now() - 20 * 864e5).toISOString(), laatst_gezien: null, ingetrokken: null };
  const reviewAbo = { pakket: 'compleet', plan: 'maand', status: 'actief', bedrag: '7.95', betaald_tot: new Date(Date.now() + 9 * 864e5).toISOString(), mollie_abonnement: 'sub_x' };
  const bewaarRv = { ab: st.abonnement, toegang: st.toegang, ap: st.apparaten };
  st.abonnement = reviewAbo; st.toegang = { ok: true, status: 'actief' }; st.apparaten = [oudAp];
  await page.evaluate(() => localStorage.removeItem('opniveau-review'));
  await page.reload(); await page.waitForSelector('#reviewKaart:not(.verborgen)');
  const rv = await page.textContent('#reviewKaart');
  ok(rv.includes('Tevreden over Op Niveau?') && rv.includes('Google Play') && !rv.includes('App Store') && !rv.includes('€') && !/ster/i.test(rv), 'reviewkaart: alleen Google Play, geen bedrag en geen sterren vooraf');
  await foto('reviewkaart', '#reviewKaart');
  await page.click('[data-review="weg"]');
  ok(await page.isHidden('#reviewKaart') && (await page.evaluate(() => localStorage.getItem('opniveau-review') || '')).startsWith('weg'), 'reviewkaart: Nu niet verbergt hem en onthoudt dat');
  await page.reload(); await page.waitForSelector('#kinderen .kaart');
  ok(await page.isHidden('#reviewKaart'), 'reviewkaart: daarna nooit meer');
  await page.evaluate(() => localStorage.removeItem('opniveau-review'));
  st.apparaten = [Object.assign({}, oudAp, { aangemaakt: new Date(Date.now() - 3 * 864e5).toISOString() })];
  await page.reload(); await page.waitForSelector('#kinderen .kaart');
  ok(await page.isHidden('#reviewKaart'), 'reviewkaart: niet als het apparaat korter dan 14 dagen gekoppeld is');
  st.apparaten = [oudAp]; st.abonnement = Object.assign({}, reviewAbo, { status: 'proef' }); st.toegang = { ok: true, status: 'proef' };
  await page.reload(); await page.waitForSelector('#kinderen .kaart');
  ok(await page.isHidden('#reviewKaart'), 'reviewkaart: niet in de proefweek');
  st.abonnement = bewaarRv.ab; st.toegang = bewaarRv.toegang; st.apparaten = bewaarRv.ap;
  await page.unroute('**/js/sociaal.js*');
  // gratis account (door beheer gemaakt): geen bedragen, en een kind erbij noemt geen prijs
  st.gratis = true; st.abonnement = { pakket: 'combi', extra: ['topo', 'typen'], plan: 'jaar', status: 'actief', betaald_tot: '2100-01-01T00:00:00Z', bedrag: null }; st.toegang = { ok: true, status: 'actief' };
  await page.reload(); await page.waitForSelector('#abonnement .status.ok');
  const abTekst = await page.textContent('#abonnement');
  ok(await page.isHidden('#reviewKaart'), 'reviewkaart: niet bij een gratis account');
  ok(abTekst.includes('Gratis account') && abTekst.includes('geen einddatum') && !abTekst.includes('€') && !abTekst.includes('opzeggen'), 'gratis account: geen bedragen, wijzigen of opzeggen');
  await page.click('#kindNieuwKnop');
  ok(await page.isHidden('#kPrijs'), 'gratis account: kind toevoegen zonder prijsmelding');
  // gratis periode voorbij (bv. vriendenmaand): geen "alles staat open" meer, wel de keuze voor een abonnement
  st.abonnement = { ...st.abonnement, betaald_tot: '2026-01-01T00:00:00Z' }; st.toegang = { ok: false, status: 'actief' };
  await page.reload(); await page.waitForSelector('#abonnement .status.uit');
  { const t = await page.textContent('#abonnement');
    ok(t.includes('gratis periode is voorbij') && !t.includes('Alle apps staan open') && await page.isVisible('#startKnop'), 'gratis periode voorbij: melding en keuze voor een abonnement');
    if (FOTO) await page.locator('#abonnement').screenshot({ path: `${FOTO}/gratis-voorbij.png` }); }
  // ---------- terug van iDEAL in een andere browser (bank-app → Safari): nog niet ingelogd, uitleg om in te loggen ----------
  { const p3 = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: FOTO ? 2 : 1 });
    p3.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina (andere browser): ' + e.message); });
    await p3.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{}};` }));
    await p3.route(SB + '/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
    await p3.goto('http://127.0.0.1:8766/account.html?betaling=terug'); await p3.waitForSelector('#inlog:not(.verborgen)');
    ok(await p3.isVisible('#terugVanIdeal') && (await p3.textContent('#terugVanIdeal')).includes('accountcode') && await p3.isVisible('#acode'), 'andere browser na iDEAL: uitleg "log in met de accountcode" boven het inlogveld');
    if (FOTO) await p3.locator('#inlog').screenshot({ path: `${FOTO}/codes-2-andere-browser.png` });
    await p3.goto('http://127.0.0.1:8766/account.html'); await p3.waitForSelector('#inlog:not(.verborgen)');
    ok(await p3.isHidden('#terugVanIdeal'), 'gewoon inloggen: geen iDEAL-uitleg');
    await p3.close(); }
  // aangemeld vanuit de Facebook- of Instagram-browser: tip om eerst Safari of Chrome te openen
  { const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]' });
    const p4 = await ctx.newPage();
    await p4.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{}};` }));
    await p4.route(SB + '/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
    await p4.goto('http://127.0.0.1:8766/account.html?aanmelden=1'); await p4.waitForSelector('#inlog:not(.verborgen)');
    ok(await p4.isVisible('#inAppBrowser') && (await p4.textContent('#inAppBrowser')).includes('Safari'), 'Facebook-browser: tip om Safari of Chrome te openen');
    await ctx.close(); }
  ok(await page.isHidden('#inAppBrowser'), 'gewone browser: geen tip');
  // ---------- de site zoals hij live staat (OPNIVEAU.toon): Compleet of één vak (Sander 9-12) ----------
  const p2 = await browser.newPage({ viewport: { width: 390, height: 900 } });
  p2.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina (toon): ' + e.message); });
  await p2.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{},toon:['rekenen','taal','topo','engels','lezen','compleet']};` }));
  await p2.route(SB + '/**', r => r.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1');
  const ov2 = async () => (await p2.textContent('.overzicht')).replace(/\s+/g, ' ');
  ok((await p2.textContent('#kiezer .stapkop')).includes('Compleet of één vak') && await p2.isChecked('input[name=kSoort][value=compleet]') && await p2.isHidden('#kVakRij'), 'toon: twee keuzes, Compleet staat vooraan aangevinkt');
  ok(!(await p2.$('input[name=kApp]')) && (await p2.textContent('#kKeuze')).includes('Nieuwe vakken komen er vanzelf bij'), 'toon: geen losse vinkjes per app meer');
  ok((await ov2()).includes('Compleet (alle vakken), per maand, 1 kind') && (await ov2()).includes('€7,95 per maand'), 'toon: Compleet per maand €7,95');
  await p2.click('label:has(input[name=kPlan][value=jaar])');
  ok((await ov2()).includes('€49 per jaar') && /pakket=compleet&plan=jaar/.test(p2.url()), 'toon: Compleet per jaar €49');
  await p2.click('label:has(input[name=kN][value="2"])');
  ok((await ov2()).includes('€88,20 per jaar'), 'toon: Compleet 2 kinderen €88,20 per jaar');
  await p2.click('label:has(input[name=kN][value="1"])');
  await p2.click('label:has(input[name=kSoort][value=een])');
  ok(await p2.isVisible('#kVakRij') && (await p2.textContent('#kVakRij')).includes('Begrijpend Lezen') && !(await p2.textContent('#kVakRij')).includes('Typen'), 'toon: één vak, keuze uit de gelanceerde vakken (zonder Typen)');
  ok(!(await p2.textContent('#kVakRij')).includes('Digitaal') && await p2.isHidden('label[data-toon=digitaal]'), 'toon: Digitaal staat er nog niet bij (niet gelanceerd)');
  await p2.click('label:has(input[name=kVak][value=topo])');
  ok((await ov2()).includes('Alleen Topo, per jaar, 1 kind') && (await ov2()).includes('€29 per jaar') && /pakket=topo&plan=jaar&n=1$/.test(p2.url()), 'toon: één vak Topo €29 per jaar');
  await p2.click('label:has(input[name=kPlan][value=maand])');
  ok((await ov2()).includes('€3,95 per maand'), 'toon: één vak €3,95 per maand');
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1&pakket=combi&extra=topo&plan=jaar');
  ok(await p2.isChecked('input[name=kSoort][value=compleet]') && (await ov2()).includes('Compleet (alle vakken), per jaar'), 'toon: oude link met Rekenen + Taal + Topo wordt Compleet');
  await p2.goto('http://127.0.0.1:8766/account.html?aanmelden=1&pakket=engels&plan=maand');
  ok(await p2.isChecked('input[name=kSoort][value=een]') && await p2.isChecked('input[name=kVak][value=engels]'), 'toon: link naar één vak (Engels) opent met dat vak');
  ok(!(await p2.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), 'toon: geen horizontaal scrollen op de telefoon');
  if (process.env.SCHERM) await p2.screenshot({ path: process.env.SCHERM, fullPage: true });
} finally { await browser.close(); }
console.log(`\nOuderportaal: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
