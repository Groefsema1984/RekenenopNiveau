// Browsertest: een leerling logt in met de inlogcode van een kaartje en oefent; de leerkracht logt in met e-mail en code
// en ziet de leerling in het docentendashboard. De app praat met de echte serverlogica (school.js) op een echte Postgres (PGlite).
// Supabase Auth (e-mailcode) wordt hier nagebootst.
// Nodig: python3 -m http.server 8765 in de map van een app met src/school.js (nu: Engels op Niveau), en playwright.
// Gebruik: node platform/tests/schoolapptest.mjs engels
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';

const APP = process.argv[2] || 'engels';
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };

const { q, db } = await maakDb();
// school met één klas, een leerkracht en twee leerlingen (via de echte functie)
const tokens = {};
const sander = (await q("insert into auth.users(email) values ('beheer@op-niveau.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [sander]);
tokens.beheer = { id: sander, email: 'beheer@op-niveau.nl', aal: 'aal2' };
const handler = schoolHandler({ db, nu: () => new Date(), async wie(t) { return tokens[t] || null; }, cfg: { origins: ['http://127.0.0.1:8765'] } });
async function roep(body, token) {
  const r = await handler(new Request('http://127.0.0.1:8791/functions/v1/school?app=' + APP, { method: 'POST', headers: Object.assign({ 'content-type': 'text/plain' }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }));
  return r.json();
}
const school = (await roep({ actie: 'school_maken', naam: 'Testschool', email: 'juf@school.nl', apps: [APP] }, 'beheer')).school.id;
const juf = (await q("insert into auth.users(email) values ('juf@school.nl') returning id"))[0].id;
tokens['jwt-juf'] = { id: juf, email: 'juf@school.nl', aal: 'aal1' };
const klas = (await roep({ actie: 'klas_maken', school, naam: 'Groep 7b', groep: 'groep 7' }, 'jwt-juf')).klas.id;
const codes = (await roep({ actie: 'leerlingen_maken', klas, aantal: 2 }, 'jwt-juf')).leerlingen;
ok(codes.length === 2, 'school, klas en 2 inlogcodes klaargezet');

// nagebootste Supabase: functie school + e-mailcode
const MAIL = { naar: '', code: '483920' };
const server = createServer(async (req, res) => {
  const delen = []; for await (const d of req) delen.push(d);
  const cors = { 'access-control-allow-origin': 'http://127.0.0.1:8765', 'access-control-allow-headers': 'authorization, content-type, apikey', 'access-control-allow-methods': 'POST, OPTIONS' };
  if (req.url.startsWith('/auth/v1/')) {
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    const b = JSON.parse(Buffer.concat(delen).toString() || '{}');
    const stuur = (s, o) => { res.writeHead(s, Object.assign({ 'content-type': 'application/json' }, cors)); res.end(JSON.stringify(o)); };
    if (!req.headers.apikey) return stuur(401, { msg: 'no apikey' });
    if (req.url === '/auth/v1/otp') { MAIL.naar = b.email; return stuur(200, {}); }
    if (req.url === '/auth/v1/verify') return b.email === 'juf@school.nl' && b.token === MAIL.code ? stuur(200, { access_token: 'jwt-juf', refresh_token: 'r1', expires_in: 3600 }) : stuur(403, { msg: 'Token has expired or is invalid' });
    return stuur(404, {});
  }
  const r = await handler(new Request('http://127.0.0.1:8791' + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(delen) }));
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(8791, '127.0.0.1');

// bypassCSP: de nep-server draait op een eigen poort, die de CSP van de app (terecht) niet kent
const browser = await chromium.launch();
try {
  // zonder SCHOOL_AAN (zoals nu live): de oude 'binnenkort'-kaart
  let page = await browser.newPage();
  await page.goto('http://127.0.0.1:8765/#inloggen'); await page.waitForSelector('#aanmelden');
  ok(!(await page.$('#sCode')), 'school staat uit: geen inlogcode-veld');
  await page.close();

  const ctx = await browser.newContext({ bypassCSP: true });
  await ctx.addInitScript(() => { window.SCHOOL_AAN = true; window.GEZIN_URL = 'http://127.0.0.1:8791'; });
  page = await ctx.newPage();
  page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
  await page.goto('http://127.0.0.1:8765/#inloggen'); await page.waitForSelector('#sCode');
  ok(true, 'inlogpagina toont het inlogcode-veld');
  await page.fill('#sCode', 'AAAAA-BBBBB'); await page.click('#sStart');
  await page.waitForSelector('.melding'); ok((await page.textContent('.melding')).includes('klopt niet'), 'verkeerde code: nette melding');
  await page.fill('#sCode', codes[0].code.toLowerCase()); await page.click('#sStart');
  await page.waitForFunction(() => ['instapIntro', 'home'].includes(document.body.dataset.scherm));
  let S = await page.evaluate(() => S);
  ok(S.school && S.school.klas === 'Groep 7b' && S.naam === 'Nr 1' && S.klas === 'groep 7' && S.code.startsWith('gz_'), 'leerling ingelogd: klas, nummer en leerjaar');
  await page.evaluate(() => { go('account'); });
  await page.fill('#sNaam', 'Noor'); await page.evaluate(() => schoolEigenNaam());
  ok(await page.evaluate(() => S.naam) === 'Noor', 'eigen naam op het apparaat');
  await page.evaluate(() => { S.niv = 5; S.aantal = 17; bewaar(false); event({ t: 'fout', niveau: 5, domein: 'G', leerdoel: 'x', opgave: 'x|mc', zeker: true, misc: 'test-denkfout' }); return sync(); });
  const v = (await q('select l.id, v.staat, v.samenvatting from public.leerling_voortgang v join public.leerlingen l on l.id = v.leerling_id'))[0];
  ok(v && v.staat.niv === 5 && v.staat.naam === '' && !JSON.stringify(v.staat).includes('Noor') && !v.staat.school, 'voortgang op de server zonder naam');
  ok(v.samenvatting['Huidig niveau'] === 5 && v.samenvatting['Opgaven gemaakt'] === 17, 'samenvatting voor het klassenoverzicht');
  ok(await page.evaluate(() => S.naam) === 'Noor' && await page.evaluate(() => outbox().length) === 0, 'naam blijft na opslaan, outbox leeg');

  // leerkracht
  const p2 = await ctx.newPage();
  p2.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina (docent): ' + e.message); });
  await p2.goto('http://127.0.0.1:8765/#docentLogin'); await p2.evaluate(() => go('docentLogin'));
  await p2.waitForSelector('#dMail'); await p2.fill('#dMail', 'juf@school.nl'); await p2.click('text=Stuur mij een code');
  await p2.waitForSelector('#dOtp'); ok(MAIL.naar === 'juf@school.nl', 'code aangevraagd voor het e-mailadres');
  await p2.fill('#dOtp', '111111'); await p2.click('#dOtp ~ .voet button');
  ok(await p2.waitForFunction(() => [...document.querySelectorAll('.melding')].some(m => m.textContent.includes('klopt niet')), null, { timeout: 5000 }).then(() => true, () => false), 'verkeerde e-mailcode: nette melding');
  await p2.fill('#dOtp', MAIL.code); await p2.click('#dOtp ~ .voet button');
  await p2.waitForFunction(() => document.body.dataset.scherm === 'docent');
  const tekst = await p2.textContent('#app');
  ok(tekst.includes('Testschool') && tekst.includes('Groep 7b') && tekst.includes('Nr 1') && tekst.includes('Nr 2'), 'dashboard: school, klas en leerlingen');
  ok(!tekst.includes('Noor'), 'eigen naam van de leerling is niet zichtbaar voor de school');
  ok(tekst.includes('test-denkfout'), 'denkfout van de klas zichtbaar');
  await p2.click('text=Groep 7b'); await p2.waitForSelector('input[type=checkbox]');
  await p2.evaluate(() => klasMic('Groep 7b', true));
  await p2.waitForSelector('.melding');
  const inst = (await q('select inst from public.klas_instellingen'))[0];
  ok(inst && inst.inst.microfoon === true, 'leerkracht zet de microfoon aan voor de klas');
  await page.evaluate(() => { S.tijd = 99; bewaar(false); return sync(); });
  ok(await page.evaluate(() => S.klasinst.microfoon) === true, 'leerling krijgt de klasinstelling');
  await p2.evaluate(id => docentLeerling(id), v.id); await p2.waitForFunction(() => document.body.dataset.scherm === 'docentLeerling');
  ok((await p2.textContent('#app')).includes('Niveau 5'), 'leerlingdetail opent');
  await p2.reload(); await p2.waitForFunction(() => typeof go === 'function'); await p2.evaluate(() => go('docentLogin'));
  await p2.waitForFunction(() => document.body.dataset.scherm === 'docent', null, { timeout: 5000 }).catch(() => {});
  ok(await p2.evaluate(() => document.body.dataset.scherm) === 'docent', 'na herladen nog ingelogd (zelfde tabblad)');
  await p2.evaluate(() => docentUitloggen());
  ok(await p2.evaluate(() => !DOC.token && !sessionStorage.getItem('eon-docent-sessie')), 'uitloggen wist de sessie');
} finally {
  await browser.close(); server.close();
}
console.log(`schoolapptest ${APP}: ${goed} goed, ${fouten} fout`);
process.exit(fouten ? 1 : 0);
