// Browsertest: een kind koppelt de app met een koppelcode en oefent; daarna stopt het abonnement.
// De app praat met de echte serverlogica (appHandler) op een echte Postgres (PGlite).
// Nodig: python3 -m http.server 8765 in de map van de app, en playwright.
// Gebruik: node platform/tests/gezinapptest.mjs [rekenen|taal|geschiedenis|topo|verkeer|typen|natuur|burgerschap]
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { maakDb } from './testdb.mjs';
import { appHandler } from '../supabase/functions/_shared/handlers.js';
import { sha256 } from '../supabase/functions/_shared/regels.js';

const APP = process.argv[2] || 'rekenen';
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };

const { q, db } = await maakDb();
const ouder = (await q("insert into auth.users(email) values ('ouder@voorbeeld.nl') returning id"))[0].id;
const kind = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Mila', 'groep 5') returning id", [ouder]))[0].id;
await q("insert into public.abonnementen(ouder_id, pakket, plan, status, proef_eind, betaald_tot) values ($1, $2, 'maand', 'proef', now() + interval '14 days', now() + interval '14 days')", [ouder, ['rekenen', 'taal'].includes(APP) ? 'combi' : APP]);
await q("insert into prive.koppelcodes(hash, kind_id, app, verloopt) values ($1, $2, $3, now() + interval '15 minutes')", [await sha256('ABCDEFGH'), kind, APP]);

const handler = appHandler({ db, nu: () => new Date(), cfg: { origins: ['http://127.0.0.1:8765'] } });
const server = createServer(async (req, res) => {
  const delen = []; for await (const d of req) delen.push(d);
  const r = await handler(new Request('http://127.0.0.1:8790' + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(delen) }));
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(8790, '127.0.0.1');

// bypassCSP: de nep-server draait op een eigen poort, die de CSP van de app (terecht) niet kent
const browser = await chromium.launch();
try {
  // zonder ouderomgeving (zoals nu live): niets van te zien
  let page = await browser.newPage();
  await page.goto('http://127.0.0.1:8765/#school');
  await page.waitForSelector('#aanmelden');
  // een app die alleen via de ouderomgeving werkt (Geschiedenis, Engels) heeft GEZIN.url al ingevuld: dan valt er niets uit te zetten
  if (await page.evaluate(() => !GEZIN.url)) {
    ok(!(await page.textContent('#app')).includes('Koppel dit apparaat'), 'ouderomgeving staat uit: geen koppel-link');
    await page.goto('http://127.0.0.1:8765/?koppel=ABCD-EFGH');
    ok(!(await page.$('#gzCode')), 'ouderomgeving staat uit: koppel-link doet niets');
  }
  await page.close();

  // met ouderomgeving
  const ctx = await browser.newContext({ bypassCSP: true });
  await ctx.addInitScript(() => { window.GEZIN_URL = 'http://127.0.0.1:8790'; });
  page = await ctx.newPage();
  page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });
  await page.goto('http://127.0.0.1:8765/#inloggen');
  await page.waitForSelector('.vpinlog a[href$="account.html"]');
  ok((await page.textContent('#app')).includes('Met een ouderaccount') && !(await page.$('#aanmelden')) && !(await page.textContent('#app')).includes('kaartje van school'), 'inlogpagina: alleen de gewone manier (op-niveau.nl), geen schoolkaartje');
  ok(await page.evaluate(() => [...document.querySelectorAll('a')].some(a => a.textContent.trim() === 'Aanmelden' && a.href.startsWith('https://op-niveau.nl/account.html?aanmelden'))), 'kop: Aanmelden gaat naar op-niveau.nl');
  await page.goto('http://127.0.0.1:8765/#school'); await page.reload(); await page.waitForSelector('#aanmelden');
  ok((await page.textContent('#app')).includes('Thuis met een ouderaccount'), '#school: volledige inlogpagina');
  // iPad in Safari: de link koppelt nog niet, maar zegt "Zet op beginscherm"; het startadres van de beginscherm-app bevat de code
  const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const ios = await browser.newContext({ bypassCSP: true, userAgent: IPAD, hasTouch: true });
  await ios.addInitScript(() => { window.GEZIN_URL = 'http://127.0.0.1:8790'; });
  let ip = await ios.newPage();
  await ip.goto('http://127.0.0.1:8765/?koppel=ABCD-EFGH');
  await ip.waitForSelector('#gzIos');
  await ip.waitForTimeout(400);
  ok((await ip.textContent('#gzIos')).includes('beginscherm') && (await ip.textContent('#gzIos')).includes('vanzelf'), 'iPad in Safari: uitleg beginscherm, koppelt vanzelf');
  ok(!(await ip.$('link[rel="manifest"]')), 'iPad in Safari: geen manifest, zodat het beginscherm dit adres met de code bewaart');
  ok((await q('select gebruikt from prive.koppelcodes where hash = $1', [await sha256('ABCDEFGH')]))[0].gebruikt === null, 'iPad in Safari: code nog niet verbruikt');
  ok((await ios.cookies()).some(c => c.name === 'opn-koppel' && c.value === 'ABCD-EFGH'), 'iPad in Safari: code als reserve bewaard');
  await ip.close();
  // de app op het beginscherm (standalone) opent met hetzelfde adres en koppelt zichzelf
  await ios.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); });
  ip = await ios.newPage();
  ip.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina (iPad): ' + e.message); });
  await ip.goto('http://127.0.0.1:8765/?koppel=ABCD-EFGH');
  await ip.waitForFunction(() => document.body.dataset.scherm === 'instapIntro' || document.body.dataset.scherm === 'home');
  ok(await ip.evaluate(() => !!(S && S.gezin && S.naam === 'Mila')), 'beginscherm-app: vanzelf gekoppeld, zonder typen');
  // volgende keer openen: zelfde startadres met de (gebruikte) code; de app blijft gewoon gekoppeld
  await ip.goto('http://127.0.0.1:8765/?koppel=ABCD-EFGH');
  await ip.waitForFunction(() => document.body.dataset.scherm === 'instapIntro' || document.body.dataset.scherm === 'home');
  ok(await ip.evaluate(() => !!(S && S.gezin)) && !(await ip.$('.melding')), 'beginscherm-app later weer geopend: blijft gekoppeld, geen foutmelding');
  await ios.close();
  await q("delete from public.apparaten where kind_id = $1", [kind]);
  await q("insert into prive.koppelcodes(hash, kind_id, app, verloopt) values ($1, $2, $3, now() + interval '7 days')", [await sha256('HJKLMNPQ'), kind, APP]);

  // laptop: een verkeerde link geeft een nette melding; een goede link koppelt meteen
  await page.goto('http://127.0.0.1:8765/?koppel=ABCD-EFGX');
  await page.waitForSelector('.melding'); ok((await page.textContent('.melding')).includes('klopt niet'), 'verkeerde code: nette melding');
  ok(await page.inputValue('#gzCode') === 'ABCD-EFGX', 'code uit de link ingevuld');
  await page.fill('#gzCode', ''); await page.type('#gzCode', 'wxyz 2345');
  ok(await page.inputValue('#gzCode') === 'WXYZ-2345', 'koppelcode typen: streepje en hoofdletters vanzelf');
  await page.goto('http://127.0.0.1:8765/?koppel=hjkl-mnpq');
  await page.waitForFunction(() => document.body.dataset.scherm === 'instapIntro' || document.body.dataset.scherm === 'home');
  const S = await page.evaluate(() => S);
  ok(S.gezin && S.id && S.code.startsWith('gz_') && S.naam === 'Mila' && S.klas === 'groep 5', 'gekoppeld: naam en groep van de ouder');
  ok(!new URL(page.url()).search, 'koppelcode weg uit de adresbalk');
  await page.evaluate(() => { S.niv = 3; S.tijd = 120; bewaar(false); event({ t: 'item', ld: 'x' }); return sync(); });
  const v = (await q('select staat from public.voortgang where kind_id = $1 and app = $2', [kind, APP]))[0];
  ok(v && v.staat.niv === 3 && !v.staat.code && !v.staat.toegang, 'voortgang opgeslagen in de ouderomgeving (zonder token)');
  ok((await q('select count(*)::int n from public.leer_events where kind_id = $1', [kind]))[0].n === 1, 'antwoord opgeslagen');
  ok(await page.evaluate(() => outbox().length) === 0, 'outbox leeg na opslaan');
  if (await page.evaluate(() => typeof opnDossierVak === 'function')) {
    const vk = (await q('select vak from public.voortgang where kind_id = $1 and app = $2', [kind, APP]))[0].vak;
    ok(vk && vk.n >= 1 && vk.n <= 12 && typeof vk.p === 'number' && Array.isArray(vk.d) && !JSON.stringify(vk).includes('Mila'), 'leerlingdossier: kleine samenvatting van dit vak opgeslagen (alleen getallen)');
  }
  await page.evaluate(() => go('account'));
  ok((await page.textContent('#app')).includes('thuis met ouderaccount'), 'accountscherm toont ouderaccount');

  // abonnement stopt
  await q("update public.abonnementen set status = 'opgezegd', betaald_tot = now() - interval '1 hour' where ouder_id = $1", [ouder]);
  await page.evaluate(() => { S.tijd = 240; bewaar(false); event({ t: 'item', ld: 'y' }); go('home'); return sync(); });
  await page.waitForFunction(() => document.body.dataset.scherm === 'gezinGesloten');
  ok(true, 'abonnement gestopt: pauzescherm');
  ok(await page.evaluate(() => outbox().length) === 1, 'antwoord blijft op het apparaat bewaard');
  await page.evaluate(() => go('home'));
  ok(await page.evaluate(() => document.body.dataset.scherm) === 'gezinGesloten', 'oefenen geblokkeerd');
  await page.reload(); await page.waitForFunction(() => document.body.dataset.scherm === 'gezinGesloten');
  ok(true, 'ook na herladen geblokkeerd');

  // weer betaald
  await q("update public.abonnementen set status = 'actief', betaald_tot = now() + interval '1 month' where ouder_id = $1", [ouder]);
  await page.click('text=Opnieuw proberen');
  await page.waitForFunction(() => document.body.dataset.scherm !== 'gezinGesloten');
  ok(true, 'abonnement weer actief: verder oefenen');
  await page.evaluate(() => sync());
  const v2 = (await q('select staat from public.voortgang where kind_id = $1 and app = $2', [kind, APP]))[0];
  ok(v2.staat.tijd === 240, 'voortgang van tijdens de pauze alsnog opgeslagen');
  ok((await q('select count(*)::int n from public.leer_events where kind_id = $1', [kind]))[0].n === 2, 'bewaard antwoord alsnog verstuurd');

  // twijfelvraag melden: knop onder de feedback, melding gaat altijd anoniem (niet mee met de opslag, 2-1-2027), het kind krijgt de vraag niet meer
  const meld = await page.evaluate(() => {
    const ld = LDS.find(l => l.niv >= 3 && vormen(l).includes('mc')) || LDS[0];
    const it = maakItem(ld.id, { seed: 4242, vorm: vormen(ld).includes('mc') ? 'mc' : undefined });
    let fb = document.getElementById('qfb'); if (!fb) { fb = document.createElement('div'); fb.id = 'qfb'; document.body.appendChild(fb); }
    fb.innerHTML = ''; meldKnop(it, { goed: false, juist: 'x', gegeven: 'y' });
    const knop = document.querySelector('#meldVak button'); if (!knop) return null;
    knop.click(); document.querySelector('input[name="meldReden"][value="taal"]').click();
    document.querySelector('#meldVak .knop:not(.zacht)').click();
    const opnieuw = maakItem(ld.id, { seed: 4242, vorm: it.vorm });
    return { vc: vraagCode(it), tekst: document.getElementById('meldVak').textContent, anders: vraagCode(opnieuw) !== vraagCode(it), ld: ld.id };
  });
  ok(meld && meld.tekst.includes('Dank je'), 'twijfelvraag gemeld via de knop');
  ok(meld && meld.anders, 'gemelde vraag komt bij dit kind niet meer terug');
  await page.evaluate(() => sync());
  const m = (await q("select data from public.leer_events where kind_id = $1 and data->>'t' = 'melding'", [kind]))[0];
  ok(meld && !m, 'melding niet bij de voortgang van het kind (altijd anoniem, expert-ict:4)');
  const lijst = await page.evaluate(() => api('sjablonen', { id: S.id, code: S.code }));
  ok(lijst.ok && Array.isArray(lijst.blok), 'lijst met uitgezette opgaven opgehaald');

  // ontkoppeld door de ouder
  await q('update public.apparaten set ingetrokken = now()');
  await page.evaluate(() => { S.tijd = 300; bewaar(false); return sync(); });
  ok(await page.evaluate(() => S.toegang && S.toegang.status === 'ontkoppeld' && !gezinToegang()), 'ingetrokken apparaat (of verwijderd account): oefenen stopt meteen');
  await page.waitForTimeout(300);
  ok((await page.textContent('body')).includes('niet meer gekoppeld'), 'kind ziet dat het apparaat niet meer gekoppeld is');
  // een nieuwe koppelcode werkt daarna weer
  await q("insert into prive.koppelcodes(hash, kind_id, app, verloopt) values ($1, $2, $3, now() + interval '1 day')", [await sha256('STUVWXYZ'), kind, APP]);
  await page.evaluate(() => go('gezinKoppel')); await page.fill('#gzCode', 'STUV-WXYZ'); await page.click('#gzStart'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => gezinToegang() && S.gezin && S.toegang.status !== 'ontkoppeld'), 'nieuwe code: weer gekoppeld en oefenen kan weer');
  if (APP === 'rekenen') {
    // eerder op dit apparaat de schoolpagina (/dekerkuil) geopend, daarna een koppellink van de ouder: niet in de school terechtkomen
    const p2 = await browser.newPage();
    await p2.goto('http://127.0.0.1:8765/?school=KU'); ok(await p2.evaluate(() => SCHOOL === 'KU'), 'schoolpagina onthoudt de school');
    await p2.goto('http://127.0.0.1:8765/?koppel=ZZZZ-ZZZZ');
    ok(await p2.evaluate(() => SCHOOL === '' && !localStorage.getItem('ron-school')), 'koppellink van de ouder: onthouden school vergeten (geen De Kerkuil)');
    // gratis instaptoets of koppelcode vanaf het startscherm van Op Niveau: ook dan geen school
    for (const q of ['schil=1&test=1', 'koppelen=1']) {
      await p2.goto('http://127.0.0.1:8765/?school=KU'); await p2.goto('http://127.0.0.1:8765/?' + q);
      ok(await p2.evaluate(() => SCHOOL === '' && !localStorage.getItem('ron-school')), 'vanaf het startscherm (?' + q + '): onthouden school vergeten (geen De Kerkuil)');
    }
    // een gewoon bezoek zonder link laat de onthouden school staan (leerlingen van de school)
    await p2.goto('http://127.0.0.1:8765/?school=KU'); await p2.goto('http://127.0.0.1:8765/');
    ok(await p2.evaluate(() => SCHOOL === 'KU'), 'gewoon bezoek: de onthouden school blijft staan');
    await p2.close();
  }
} finally { await browser.close(); server.close(); }
console.log(`\nGezin in de app (${APP}): ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
