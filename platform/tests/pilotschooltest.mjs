// Browsertest van begin tot eind: schoolpilot (De Kerkuil) op het scholenplatform, met codes in plaats van e-mailadressen.
// Leerling logt in met een kaartje, leerkracht met de docentcode, directie met de kwaliteitscode (app + kwaliteitsdashboard),
// bestuur met de bestuurscode. De app praat met de echte serverlogica (school.js) op een echte Postgres (PGlite).
// Nodig: python3 -m http.server 8765 in de hoofdmap van de app, en playwright.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const { q, db } = await maakDb();
const beheer = (await q("insert into auth.users(email) values ('beheer@op-niveau.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [beheer]);
const F = schoolHandler({ db, nu: () => new Date(), async wie(t) { return t === 'beheer' ? { id: beheer, email: 'beheer@op-niveau.nl', aal: 'aal2' } : null; }, cfg: { origins: ['http://127.0.0.1:8765'] } });
const roep = async (body, token) => (await F(new Request('https://x/functions/v1/school?app=rekenen', { method: 'POST', headers: Object.assign({ 'content-type': 'text/plain' }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }))).json();
const b = await roep({ actie: 'bestuur_maken', naam: 'Stichting Voorbeeld' }, 'beheer');
const s = await roep({ actie: 'school_maken', naam: 'Kindcentrum De Kerkuil', apps: ['rekenen'], prefix: 'KU', bestuur: b.bestuur.id }, 'beheer');
const inr = await roep({ actie: 'school_inrichten', school: s.school.id, klassen: [{ naam: 'Groep 5A', groep: 'groep 5' }, { naam: 'Groep 6B', groep: 'groep 6' }], leerlingen: 3 }, 'beheer');
ok(inr.ok, 'school ingericht met 2 groepen');

// bypassCSP: de nep-server draait op een eigen poort, die de CSP van de app (terecht) niet kent
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ bypassCSP: true });
  await ctx.route(/pgdnappzbdlukhtjpkhk\.supabase\.co\/functions\/v1\/school/, async route => {
    const r = route.request();
    const res = await F(new Request(r.url(), { method: r.method(), headers: Object.assign({}, r.headers(), { origin: 'http://127.0.0.1:8765', 'x-forwarded-for': '10.0.0.5' }), body: r.method() === 'POST' ? r.postData() : undefined }));
    const body = await res.text();
    await route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => { fouten++; console.log('✗ fout in de pagina: ' + e.message); });

  // ---------- leerling met kaartje ----------
  await page.goto('http://127.0.0.1:8765/?school=KU');
  await page.waitForSelector('#pCode');
  await page.fill('#pCode', inr.groepen[0].leerlingen[0].code); await page.fill('#pNaam', 'Noor'); await page.check('#pToe');
  await page.click('#pStart');
  await page.waitForFunction(() => ['instapIntro', 'schil'].includes(document.body.dataset.scherm));
  ok(await page.evaluate(() => S.pilot === 'KU' && S.pilotNr === 1 && S.klas === 'groep 5' && S.naam === 'Noor'), 'leerling logt in met het kaartje (groep 5, nummer 1)');
  await page.evaluate(async () => { S.niv = 3; S.max = 3; S.plaatsing = { niv: 3, tijd: Date.now(), vragen: 10, goed: 6 }; S.upd = Date.now(); bewaar(false);
    event({ t: 'toets', soort: 'Instaptoets', niveau: 3, totaal: 60 }); await sync(); });
  const v = (await q("select v.staat, v.samenvatting from public.leerling_voortgang v"))[0];
  ok(v && v.samenvatting['Huidig niveau'] === 3 && v.samenvatting['Startniveau'] === 3 && 'Oefentijd 4 weken (min)' in v.samenvatting, 'samenvatting (alleen getallen) staat op de server');
  const alles = JSON.stringify(await q('select * from public.leerlingen')) + JSON.stringify(await q('select * from public.leerling_voortgang')) + JSON.stringify(await q('select * from public.leerling_events'));
  ok(!alles.includes('Noor'), 'de voornaam van de leerling staat nergens op de server');

  // ---------- meting voor en na (anoniem per groep) ----------
  await page.evaluate(() => { try { sessionStorage.setItem(SCHIL_SESSIE, '1') } catch (e) {} go('home'); });
  ok(await page.evaluate(() => document.body.dataset.scherm === 'pilotMetingLater' && /volgende keer/.test(document.body.innerText)), 'direct na de instaptoets: klaar voor vandaag, startmeting de volgende keer');
  await page.evaluate(() => { S.plaatsing.tijd = Date.now() - 4 * 36e5; go('home'); });
  ok(await page.evaluate(() => document.body.dataset.scherm === 'pilotMeting' && /Startmeting/.test(document.body.innerText)), 'volgende sessie: eerst de startmeting');
  await page.evaluate(async () => { S.meting = { voor: { tijd: Date.now() - 40 * 864e5, niv: 3, totaal: 55, per: {}, lds: [] } }; bewaar(false);
    event({ t: 'toets', soort: 'Voormeting', niveau: 3, totaal: 55 }); await sync(); go('home'); });
  ok(await page.evaluate(() => document.body.dataset.scherm === 'home'), 'na de startmeting gewoon oefenen; eindmeting nog dicht');
  ok(await page.evaluate(() => !/Start nameting/.test(SCHERMEN.meting())), 'pilotleerling kan de eindmeting niet zelf te vroeg starten');

  // ---------- leerkracht met docentcode ----------
  await page.evaluate(() => go('docentLogin'));
  await page.fill('#dCode', inr.groepen[0].docentcode); await page.evaluate(() => docentIn());
  await page.waitForFunction(() => document.body.dataset.scherm === 'docent');
  const tekst = await page.textContent('#app');
  ok(tekst.includes('Nr 1') && tekst.includes('Groep 5A') && !tekst.includes('Groep 6B'), 'leerkracht ziet de eigen groep, met nummers');
  ok(!(await page.isVisible('text=worden alle gegevens van de school gewist')), 'leerkracht: geen wis-seintje zonder wisdatum binnen 30 dagen');
  await q("update public.scholen set wissen_op = current_date + 20 where prefix = 'KU'");
  await page.evaluate(() => docentVernieuw());
  ok(await page.waitForSelector('text=worden alle gegevens van de school gewist', { timeout: 5000 }).then(() => true, () => false), 'leerkracht: seintje 20 dagen voor de wisdatum');
  await q("update public.scholen set wissen_op = null where prefix = 'KU'");
  await page.waitForSelector('#dossierKaart table', { timeout: 5000 }).catch(() => {});
  const dos = await page.textContent('#dossierKaart').catch(() => '');
  ok(dos.includes('Alle vakken') && dos.includes('Rekenen') && dos.includes('Nr 1'), 'leerkracht ziet het leerlingdossier: alle vakken per leerlingnummer');
  ok((await q('select vak from public.leerling_voortgang'))[0].vak.n === 3, 'samenvatting voor het leerlingdossier staat op de server (niveau 3)');
  await page.evaluate(() => docCodes()); await page.waitForFunction(() => document.body.dataset.scherm === 'codekaarten');
  ok((await page.textContent('#app')).includes('zitten in de envelop'), 'kaartjes: uitleg dat de codes op papier staan');
  await page.evaluate(async () => { await klasInstZet('Groep 5A', 'nameting', true); });
  ok((await q("select inst from public.klas_instellingen"))[0].inst.nameting === true, 'leerkracht zet de eindmeting open voor de groep');
  await page.evaluate(async () => { await sync(); go('home'); });
  ok(await page.evaluate(() => S.klasinst.nameting === true && document.body.dataset.scherm === 'pilotMeting' && /Eindmeting/.test(document.body.innerText)), 'leerling krijgt daarna de eindmeting');
  await page.evaluate(async () => { S.meting.na = { tijd: Date.now(), niv: 3, totaal: 70, per: {}, lds: [] }; bewaar(false); event({ t: 'toets', soort: 'Nameting', niveau: 3, totaal: 70 }); await sync(); go('home'); });
  ok(await page.evaluate(() => document.body.dataset.scherm === 'home'), 'na de eindmeting gewoon verder oefenen');

  // ---------- directie met kwaliteitscode: in de app en door naar het kwaliteitsdashboard ----------
  await page.evaluate(() => { DOC.data = null; go('docentLogin') });
  await page.fill('#dCode', inr.kwaliteitscode); await page.evaluate(() => docentIn());
  await page.waitForFunction(() => document.body.dataset.scherm === 'docent');
  ok((await page.textContent('#app')).includes('Groep 6B'), 'kwaliteitscode ziet in de app alle groepen');
  await page.click('text=Kwaliteitsdashboard');
  await page.waitForSelector('.paginakop h1');
  await page.locator('.paginakop h1', { hasText: 'Overzicht school' }).waitFor();
  ok((await page.textContent('#schoolNaam')) === 'Kindcentrum De Kerkuil', 'kwaliteitsdashboard opent vanzelf met de echte school');
  ok(await page.isHidden('#demoband') && await page.isHidden('#tabs [data-tab="bestuur"]'), 'geen demoband, geen bestuurstab voor de school');
  for (const t of ['groepen', 'leerlingen', 'denkfouten', 'effect', 'downloaden']) {
    await page.click(`#tabs [data-tab="${t}"]`);
    ok(!/undefined|NaN|\[object/.test(await page.textContent('#inhoud')), `onderdeel ${t} werkt met echte (nog lege) gegevens`);
  }
  // noodknop: de schoolleiding vervangt zelf de kwaliteitscode (staat op Downloaden)
  page.once('dialog', dlg => dlg.accept());
  await page.click('[data-actie="codeVervang"]');
  await page.waitForSelector('.nieuwecode', { timeout: 5000 }).catch(() => {});
  const nieuw = (await page.textContent('.nieuwecode').catch(() => '')).trim();
  ok(/^KU-/.test(nieuw) && nieuw !== inr.kwaliteitscode, 'schoolleiding maakt zelf een nieuwe kwaliteitscode en ziet hem één keer');
  await page.click('#tabs [data-tab="overzicht"]');
  ok(!/klopt niet/.test(await page.textContent('#inhoud')), 'dashboard blijft werken met de nieuwe code');
  await page.click('#uitlog');
  await page.waitForSelector('#code');

  // ---------- bestuur ----------
  await page.fill('#code', b.bestuurscode); await page.click('#fCode button[type=submit]');
  await page.locator('.paginakop h1', { hasText: 'Bestuursoverzicht' }).waitFor();
  ok(await page.isHidden('#tabs [data-tab="groepen"]') && (await page.textContent('#inhoud')).includes('Kindcentrum De Kerkuil'), 'bestuur ziet alleen het bestuursoverzicht');
  ok(!(await page.textContent('#inhoud')).includes('Groep 5A'), 'bestuur ziet geen groepen');
  await page.click('#uitlog'); await page.waitForSelector('#code');
  await page.fill('#code', 'KU-AAAAA-AAAAA'); await page.click('#fCode button[type=submit]');
  await page.waitForSelector('.fouttekst');
  ok((await page.textContent('.fouttekst')).includes('klopt niet'), 'foute code: nette melding');
} finally { await browser.close(); }
console.log(fouten ? `\n${fouten} fout(en)` : `\npilotschooltest: ${goed} goed`);
process.exit(fouten ? 1 : 0);
