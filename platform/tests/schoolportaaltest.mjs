// Browsertest van het schoolportaal (school.html): de schoolbeheerder maakt een klas, inlogcodes en een uitnodiging.
// Supabase Auth is nagebootst; de functie `school` is de echte serverlogica op een echte Postgres (PGlite).
// Nodig: python3 -m http.server 8766 --directory platform/site
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };

const { q, db } = await maakDb();
const SB = 'https://test.supabase.co';
const tokens = {};
const handler = schoolHandler({ db, nu: () => new Date(), async wie(t) { return tokens[t] || null; }, cfg: { origins: ['http://127.0.0.1:8766'] } });
const roep = async (body, token) => (await handler(new Request(SB + '/functions/v1/school?app=engels', { method: 'POST', headers: { authorization: 'Bearer ' + token }, body: JSON.stringify(body) }))).json();
const beheer = (await q("insert into auth.users(email) values ('beheer@op-niveau.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [beheer]); tokens.b = { id: beheer, email: 'beheer@op-niveau.nl', aal: 'aal2' };
await roep({ actie: 'school_maken', naam: 'Basisschool Het Testje', email: 'directie@testje.nl', apps: ['engels', 'rekenen'], wissen_op: '2027-09-01' }, 'b');
const dir = (await q("insert into auth.users(email) values ('directie@testje.nl') returning id"))[0].id;
const jwt = 'h.' + Buffer.from(JSON.stringify({ sub: dir, exp: 9999999999 })).toString('base64url') + '.s';
tokens[jwt] = { id: dir, email: 'directie@testje.nl', aal: 'aal1' };
const gebruiker = { id: dir, email: 'directie@testje.nl', aud: 'authenticated', role: 'authenticated' };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
page.on('dialog', d => d.type() === 'prompt' ? d.accept('Groep 6') : d.accept());
await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `window.OPNIVEAU={supabaseUrl:'${SB}',supabaseAnonKey:'anon-test',apps:{rekenen:'https://rekenenopniveau.nl/'}};` }));
await page.route(SB + '/**', async r => {
  const u = new URL(r.request().url());
  const json = (b, s = 200) => r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b) });
  if (u.pathname === '/auth/v1/otp') return json({});
  if (u.pathname === '/auth/v1/verify') return json({ access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: 9999999999, refresh_token: 'r', user: gebruiker });
  if (u.pathname === '/auth/v1/logout') return r.fulfill({ status: 204 });
  if (u.pathname === '/functions/v1/school') {
    const res = await handler(new Request(u.href, { method: 'POST', headers: r.request().headers(), body: r.request().postData() }));
    return r.fulfill({ status: res.status, contentType: 'application/json', body: await res.text() });
  }
  return json({ message: 'niet nagebootst' }, 404);
});
try {
  await page.goto('http://127.0.0.1:8766/school.html');
  await page.fill('#email', 'directie@testje.nl'); await page.click('#fMail button[type=submit]');
  await page.fill('#otp', '123456'); await page.click('#fCode button[type=submit]');
  await page.waitForSelector('#beheer:not(.verborgen)');
  ok((await page.textContent('#schoolNaam')) === 'Basisschool Het Testje', 'schoolbeheerder ziet de eigen school');
  ok((await page.textContent('#wisInfo')).includes('2027'), 'wisdatum uit de afspraak staat erbij');
  await page.fill('#kNaam', 'Groep 6'); await page.selectOption('#kGroep', 'groep 6'); await page.click('#fKlas button');
  await page.waitForSelector('text=Leerlingen en codes');
  ok((await page.textContent('#klassen')).includes('groep 6'), 'klas toegevoegd');
  await page.click('[data-klas]'); await page.waitForSelector('#klasKaart:not(.verborgen)');
  await page.fill('#lAantal', '3'); await page.click('#fLeerlingen button');
  await page.waitForSelector('.codekaart');
  const codes = await page.$$eval('.inlogcode', x => x.map(e => e.textContent));
  ok(codes.length === 3 && codes.every(c => /^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(c)), '3 kaartjes met inlogcode');
  ok((await page.textContent('.codekaart')).includes('Rekenen op Niveau'), 'kaartje noemt de apps van de school');
  ok((await page.$$('#leerlingen tr')).length === 4, 'leerlingenlijst toont 3 leerlingen');
  const r = await (await handler(new Request(SB + '/functions/v1/school?app=engels', { method: 'POST', headers: { 'x-forwarded-for': '10.0.0.9' }, body: JSON.stringify({ actie: 'aanmelden', code: codes[1] }) }))).json();
  ok(r.ok && r.naam === 'Nr 2', 'code van het kaartje werkt in de app');
  ok(!(await page.$('[data-naam]')), 'geen naamveld: op de server staan geen namen');
  // docentcode voor de klas: de leerkracht logt daarmee in, zonder e-mail
  await page.click('[data-dc]'); await page.locator('.codekaart', { hasText: 'Docentcode' }).waitFor();
  const dc = await page.textContent('.inlogcode');
  ok(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(dc), 'docentcode getoond om te printen');
  const d = await (await handler(new Request(SB + '/functions/v1/school?app=engels', { method: 'POST', headers: { 'x-forwarded-for': '10.0.0.9' }, body: JSON.stringify({ actie: 'docent_code', code: dc }) }))).json();
  ok(d.ok && d.token.startsWith('dc.'), 'docentcode werkt in de app');
  ok((await page.textContent('#klassen')).includes('Nieuwe docentcode'), 'klas heeft nu een docentcode');
  await page.fill('#dEmail', 'juf@testje.nl'); await page.check('input[name=dKlas]'); await page.click('#fDocent button[type=submit]');
  await page.waitForSelector('text=juf@testje.nl');
  ok((await page.textContent('#docenten')).includes('uitgenodigd'), 'leerkracht uitgenodigd voor de klas');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
  ok(/op-niveau-Basisschool-Het-Testje\.json$/.test(dl.suggestedFilename()), 'alle gegevens te downloaden');
  await page.click('[data-klaswis]'); await page.locator('#klassen', { hasText: 'Nog geen klassen' }).waitFor();
  ok((await q('select count(*)::int n from public.leerlingen'))[0].n === 0, 'klas verwijderd na bevestiging met de naam');
} finally { await browser.close(); }
console.log(`schoolportaaltest: ${goed} goed, ${fouten} fout`);
process.exit(fouten ? 1 : 0);
