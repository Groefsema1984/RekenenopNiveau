// Browsertest: een ander vak dan Rekenen (Taal of Begrijpend Lezen) op het scholenplatform. De leerling logt in met
// hetzelfde kaartje als bij Rekenen; het vak komt in het leerlingdossier van de leerkracht.
// Niet in CI (de vakken staan in andere repo's). Draaien: serveer TaalopNiveau op 8770 en doorsturen-op-niveau op 8771,
// dan node platform/tests/vakschooltest.mjs (beide) of VAK=taal / VAK=lezen.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';
let fouten = 0; const ok = (v, t) => { console.log((v ? '✓ ' : '✗ ') + t); if (!v) fouten++; };
const { q, db } = await maakDb();
const beheer = (await q("insert into auth.users(email) values ('b@x.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [beheer]);
const F = schoolHandler({ db, nu: () => new Date(), async wie(t) { return t === 'beheer' ? { id: beheer, email: 'b@x.nl', aal: 'aal2' } : null; }, cfg: { origins: ['http://127.0.0.1:8770','http://127.0.0.1:8771'] } });
const roep = async (body, token, app='rekenen') => (await F(new Request('https://x/functions/v1/school?app='+app, { method: 'POST', headers: Object.assign({ 'content-type': 'text/plain' }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }))).json();
const b = await roep({ actie: 'bestuur_maken', naam: 'Stichting V' }, 'beheer');
const s = await roep({ actie: 'school_maken', naam: 'Kindcentrum De Kerkuil', apps: ['rekenen','taal','lezen'], prefix: 'KU', bestuur: b.bestuur.id }, 'beheer');
const inr = await roep({ actie: 'school_inrichten', school: s.school.id, klassen: [{ naam: 'Groep 5A', groep: 'groep 5' }], leerlingen: 3 }, 'beheer');
const VAKKEN = { taal: { url: 'http://127.0.0.1:8770/?school=KU', origin: 'http://127.0.0.1:8770' }, lezen: { url: 'http://127.0.0.1:8771/begrijpend-lezen/index.html?school=KU', origin: 'http://127.0.0.1:8771' } };
const welke = process.env.VAK ? [process.env.VAK] : Object.keys(VAKKEN);
const br = await chromium.launch();
for (const [i, vak] of welke.entries()) {
  const V = VAKKEN[vak], ctx = await br.newContext();
  await ctx.route(/supabase\.co\/functions\/v1\/school/, async route => { const r = route.request();
    const res = await F(new Request(r.url(), { method: r.method(), headers: Object.assign({}, r.headers(), { origin: V.origin, 'x-forwarded-for': '10.0.0.' + (5 + i) }), body: r.method() === 'POST' ? r.postData() : undefined }));
    await route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() }); });
  await ctx.route(/unsplash|\/stem|aoede|\.mp3/, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => { fouten++; console.log('✗ pagina: ' + e.message); });
  const code = inr.groepen[0].leerlingen[i].code, nr = i + 1;
  await p.goto(V.url); await p.waitForTimeout(1500);
  const veld = vak === 'taal' ? '#sCode' : '#blSCode', knop = vak === 'taal' ? '#sStart' : '#blSchoolKnop';
  ok(await p.locator(veld).count() === 1, vak + ' met ?school=KU: inlogscherm met kaartje');
  await p.fill(veld, code); await p.click(knop); await p.waitForTimeout(1500);
  if (vak === 'taal') {
    ok(await p.evaluate(() => !!(S && S.school && S.srv && S.id)), 'taal: ingelogd met kaartje (schoolaccount)');
    await p.evaluate(async () => { S.niv = 4; S.upd = Date.now(); bewaar(); await sync(); });
  } else {
    ok(await p.evaluate(() => !!(B && B.gezin && B.gezin.via === 'school')), 'lezen: ingelogd met kaartje (schoolaccount)');
    await p.evaluate(async () => { B.groep = 5; B.niv = 3; B.dagen = ['2026-12-09', '2026-12-10']; B.upd = Date.now(); blBewaar(); await blGzSync(); });
  }
  await p.waitForTimeout(1500);
  const dos = await roep({ actie: 'dossier', docentcode: inr.groepen[0].docentcode });
  const l = dos.leerlingen.find(x => x.nummer === nr);
  ok(l && l.vakken[vak] && l.vakken[vak].n >= 1, vak + ' staat in het dossier van de leerkracht (' + JSON.stringify(l && l.vakken[vak]) + ')');
  if (vak === 'lezen') ok(l.vakken.lezen.od === 2, 'lezen: oefendagen gaan mee');
  await ctx.close();
}
// school zonder het vak: nette weigering
const s2 = await roep({ actie: 'school_maken', naam: 'Andere School', apps: ['rekenen'], prefix: 'AS', bestuur: b.bestuur.id }, 'beheer');
const inr2 = await roep({ actie: 'school_inrichten', school: s2.school.id, klassen: [{ naam: 'Groep 6A', groep: 'groep 6' }], leerlingen: 1 }, 'beheer');
const c2 = await br.newContext();
await c2.route(/supabase\.co\/functions\/v1\/school/, async route => { const r = route.request();
  const res = await F(new Request(r.url(), { method: 'POST', headers: Object.assign({}, r.headers(), { origin: 'http://127.0.0.1:8770', 'x-forwarded-for': '10.0.1.9' }), body: r.postData() }));
  await route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() }); });
const p2 = await c2.newPage(); await p2.goto('http://127.0.0.1:8770/?school=AS'); await p2.waitForTimeout(1200);
await p2.fill('#sCode', inr2.groepen[0].leerlingen[0].code); await p2.click('#sStart'); await p2.waitForTimeout(1000);
ok(/gebruikt deze app \(nog\) niet/.test(await p2.textContent('body')), 'school zonder het vak: nette melding');
await br.close(); console.log(fouten ? fouten + ' fout(en)' : 'vakschooltest: alles goed'); process.exit(fouten ? 1 : 0);
