// Browsertest van Rekenen op Niveau op school via het platform van Op Niveau (zoals bij De Kerkuil):
// leerling logt in met het kaartje (10 tekens), voornaam blijft op het apparaat, leerkracht logt in met de docentcode
// van de groep (geen e-mail), kaartjes beheren, werkbladen, wissen, en de demo blijft helemaal lokaal.
// De app praat met de echte serverlogica (school.js) op een echte Postgres (PGlite). Niets gaat naar Google.
// Nodig: python3 -m http.server 8765 --bind 127.0.0.1 in de hoofdmap van Rekenen op Niveau, en playwright.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };

const { q, db } = await maakDb();
const tokens = {};
const beheer = (await q("insert into auth.users(email) values ('beheer@op-niveau.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [beheer]);
tokens.b = { id: beheer, email: 'beheer@op-niveau.nl', aal: 'aal2' };
const handler = schoolHandler({ db, nu: () => new Date(), async wie(t) { return tokens[t] || null; }, cfg: { origins: ['http://127.0.0.1:8765'] } });
const roep = async (body, token) => (await handler(new Request('https://x.supabase.co/functions/v1/school?app=rekenen', { method: 'POST',
  headers: Object.assign({ 'x-forwarded-for': '10.0.0.1' }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }))).json();

// Op Niveau zet de school klaar zonder schoolbeheerder of e-mail: klas, kaartjes en een docentcode
const school = (await roep({ actie: 'school_maken', naam: 'Kindcentrum Test', apps: ['rekenen'] }, 'b')).school.id;
ok(!!school, 'school aangemaakt zonder e-mailadres');
const klas = (await roep({ actie: 'klas_maken', school, naam: '5A', groep: 'groep 5' }, 'b')).klas.id;
const kaartjes = (await roep({ actie: 'leerlingen_maken', klas, aantal: 3 }, 'b')).leerlingen;
const docentcode = (await roep({ actie: 'klas_docentcode', klas }, 'b')).code;
ok(kaartjes.length === 3 && /^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(docentcode), '3 kaartjes en een docentcode klaargezet');

const PLATFORM = 'https://pgdnappzbdlukhtjpkhk.supabase.co';
const naarPlatform = [], naarGoogle = [], extern = [], errs = [];
async function routes(ctx) {
  await ctx.route(PLATFORM + '/**', async r => {
    naarPlatform.push(r.request().url());
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type' } });
    const res = await handler(new Request(r.request().url(), { method: 'POST', headers: Object.assign({}, r.request().headers(), { 'x-forwarded-for': '10.0.0.5' }), body: r.request().postData() }));
    await r.fulfill({ status: res.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: await res.text() });
  });
  await ctx.route(/script\.google\.com/, r => { naarGoogle.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":false,"fout":"Google hoort niet aangeroepen te worden"}' }); });
}
const URL = 'http://127.0.0.1:8765/index.html?school=KU';
const browser = await chromium.launch();
try {
  const c = await browser.newContext({ viewport: { width: 1180, height: 820 } }); await routes(c);
  const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  p.on('request', r => { const u = r.url(); if (!/127\.0\.0\.1|supabase\.co|script\.google\.com/.test(u) && !/^(data|blob):/.test(u)) extern.push(u); });
  await p.goto(URL); await p.waitForTimeout(500);
  ok(await p.locator('#pCode').count() === 1, 'schoolpagina: inloggen met kaartje');
  // leerling
  await p.fill('#pCode', kaartjes[0].code.toLowerCase()); await p.fill('#pNaam', 'Fleur'); await p.check('#pToe'); await p.click('#pStart'); await p.waitForTimeout(900);
  const S = await p.evaluate(() => S);
  ok(S && S.naam === 'Fleur' && S.klas === 'groep 5' && S.pilotNr === 1 && S.srv.startsWith(PLATFORM) && S.school && S.school.klas === '5A', 'leerling ingelogd: groep 5, nummer 1, voornaam alleen op het apparaat');
  await p.evaluate(() => { S.niv = 3; S.max = 3; S.aantal = 12; bewaar(false); event({ t: 'fout', niveau: 3, domein: 'G', leerdoel: LDS.find(l => l.niv === 3).id, opgave: 'x', type: 'open', trede: 3, gegeven: '1', juist: '2', misc: 'plaatswaarde' }); return sync(); });
  await p.waitForTimeout(800);
  const v = (await q('select staat, samenvatting from public.leerling_voortgang'))[0];
  ok(v && v.staat.niv === 3 && v.samenvatting['Huidig niveau'] === 3 && v.samenvatting['Opgaven gemaakt'] === 12, 'voortgang en samenvatting op het platform');
  ok(!JSON.stringify(await q('select * from public.leerling_voortgang')).includes('Fleur') && !JSON.stringify(await q('select * from public.leerling_events')).includes('Fleur'), 'voornaam niet op de server');
  ok((await q("select count(*)::int n from public.leerling_events where soort = 'fout'"))[0].n === 1, 'fout opgeslagen bij het nummer');
  await p.evaluate(() => go('pilotInfo'));
  const info = await p.locator('#app').innerText();
  ok(/Europese Unie/.test(info) && !/Google/.test(info), 'uitleg voor ouders: EU-platform, geen Google');
  // ander apparaat: zelfde kaartje, voortgang terug
  const c2 = await browser.newContext(); await routes(c2); const p2 = await c2.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(URL); await p2.waitForTimeout(400);
  await p2.fill('#pCode', kaartjes[0].code); await p2.fill('#pNaam', 'Fleur'); await p2.check('#pToe'); await p2.click('#pStart'); await p2.waitForTimeout(900);
  ok(await p2.evaluate(() => S && S.niv === 3 && S.naam === 'Fleur'), 'zelfde kaartje op een andere computer: voortgang terug');
  await c2.close();
  // leerkracht met de docentcode
  await p.evaluate(() => go('docentLogin')); await p.fill('#dCode', docentcode.toLowerCase()); await p.click('text=Inloggen'); await p.waitForTimeout(900);
  const dt = await p.locator('#app').innerText();
  ok(/Kindcentrum Test/.test(dt) && /Nr 1/.test(dt) && !/Fleur/.test(dt), 'docent ziet de groep, leerlingen als nummer');
  ok(await p.evaluate(() => sessionStorage.getItem('ron-docent-sessie') !== null && !/Voorleesstem/.test(document.body.innerText)), 'sessie alleen in dit tabblad, geen voorleesstem-instelling');
  // kaartjes
  await p.click('text=Codekaartjes'); await p.waitForTimeout(600);
  ok(await p.locator('#app tbody tr').count() === 3, 'kaartjesoverzicht: 3 nummers');
  await p.click('text=Extra kaartje'); await p.waitForTimeout(800);
  ok(await p.locator('.codekaartje').count() === 1 && /nummer 4/.test(await p.locator('.codekaartje').innerText()), 'extra kaartje nummer 4 om te printen');
  ok((await q('select count(*)::int n from public.leerlingen'))[0].n === 4, 'nieuwe leerling op de server (alleen nummer)');
  // werkbladen en IEP
  const wb = await p.evaluate(() => wbLaad('5A'));
  ok(wb.length === 4 && wb[0].naam === 'Nr 1' && wb[0].fb !== undefined, 'werkbladgegevens per nummer');
  const iep = await p.evaluate(id => api('iep', { docentcode: DOC.code, rijen: [{ id, moment: '2027-01', onderdeel: 'Rekenen', niveau: '5a', score: 52 }] }), kaartjes[0].id);
  ok(iep.bewaard === 1, 'IEP-resultaat opgeslagen');
  // gegevens van één leerling wissen
  await p.evaluate(() => go('docent')); await p.waitForTimeout(300); await p.click('text=Nr 2'); await p.waitForTimeout(700);
  await p.click('text=Gegevens wissen'); await p.waitForTimeout(900);
  ok((await q('select count(*)::int n from public.leerlingen'))[0].n === 3, 'docent wist de leerling');
  await p.evaluate(() => docentUitloggen()); await p.waitForTimeout(300);
  ok(await p.evaluate(() => sessionStorage.getItem('ron-docent-sessie') === null && !DOC.token), 'uitloggen wist de sessie');
  // demo: helemaal lokaal
  const c3 = await browser.newContext(); await routes(c3); const p3 = await c3.newPage(); p3.on('pageerror', e => errs.push(e.message)); p3.on('dialog', d => d.accept());
  const voor = naarPlatform.length;
  await p3.goto(URL); await p3.waitForTimeout(400);
  await p3.evaluate(() => go('docentLogin')); await p3.fill('#dCode', 'demo'); await p3.click('text=Inloggen'); await p3.waitForTimeout(500);
  ok(/demo met verzonnen leerlingen/.test(await p3.locator('#app').innerText()), 'docentdemo met verzonnen leerlingen');
  await p3.evaluate(() => go('pilotWelkom')); await p3.fill('#pCode', 'demo'); await p3.fill('#pNaam', 'Sam'); await p3.check('#pToe'); await p3.click('#pStart'); await p3.waitForTimeout(400);
  await p3.evaluate(() => { S.niv = 3; event({ t: 'fout', niveau: 3 }); return sync(); });
  ok(await p3.evaluate(() => S.demo && !S.srv) && naarPlatform.length === voor, 'demo stuurt niets naar het platform');
  ok(naarGoogle.length === 0, 'niets naar Google' + (naarGoogle.length ? ': ' + naarGoogle[0] : ''));
  ok(extern.length === 0, 'geen verzoeken naar andere partijen' + (extern.length ? ': ' + extern.slice(0, 3).join(', ') : ''));
  ok(!errs.length, 'geen fouten in de pagina' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
} finally { await browser.close(); }
console.log(`kerkuilapptest: ${goed} goed, ${fouten} fout`);
process.exit(fouten ? 1 : 0);
