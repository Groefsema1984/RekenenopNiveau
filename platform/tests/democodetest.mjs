// Democode per school (promotiepakket, keuze Sander 10-12-2026): beheer maakt een code die 30 dagen in elke app werkt,
// op elk apparaat en meer dan één keer; elk apparaat krijgt een eigen proefleerling. Daarna wordt alles gewist.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/democodetest.mjs
import { maakDb } from './testdb.mjs';
import { ouderHandler, appHandler } from '../supabase/functions/_shared/handlers.js';
import { normaliseerKoppelcode, sha256, DEMO_DAGEN, KEURDER_DAGEN, plusDagen } from '../supabase/functions/_shared/regels.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const { q, db } = await maakDb();

let NU = new Date();
const tokens = {};
const deps = {
  db, nu: () => NU, mollie: {},
  async wie(t) { return tokens[t] || null; },
  async verwijderGebruiker(id) { await q('delete from auth.users where id = $1', [id]); },
  async maakGebruiker({ email }) { return (await q('insert into auth.users(email) values ($1) returning id', [email]))[0].id; },
  async zetInlog() {},
  cfg: { site: 'https://op-niveau.nl', origins: ['https://op-niveau.nl', 'https://rekenenopniveau.nl'], appRekenen: 'https://rekenenopniveau.nl/', emailSleutel: 'test-sleutel-1234567890' },
};
const ouderF = ouderHandler(deps), appF = appHandler(deps);
async function ouder(token, body) {
  const r = await ouderF(new Request('https://x.supabase.co/functions/v1/ouder', { method: 'POST', headers: { origin: 'https://op-niveau.nl', 'content-type': 'application/json', 'x-forwarded-for': '10.1.0.1', authorization: 'Bearer ' + token }, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
}
async function app(naam, body, ip = '10.0.0.1') {
  const r = await appF(new Request('https://x.supabase.co/functions/v1/app?app=' + naam, { method: 'POST', headers: { origin: 'https://rekenenopniveau.nl', 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': ip }, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
}

const S = (await q("insert into auth.users(email) values ('beheer@voorbeeld.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [S]);
tokens.b1 = { id: S, aal: 'aal1' }; tokens.b2 = { id: S, aal: 'aal2' };
const gewoon = (await q("insert into auth.users(email) values ('ouder@voorbeeld.nl') returning id"))[0].id;
tokens.o = { id: gewoon, aal: 'aal2' };

ok(!(await ouder('b1', { actie: 'beheer_democode' })).ok, 'zonder tweestapsverificatie geen democode');
ok(!(await ouder('o', { actie: 'beheer_democode' })).ok, 'een gewone ouder maakt geen democode');
ok(!(await ouder('b2', { actie: 'beheer_democode', omschrijving: '<b>' })).ok, 'omschrijving zonder < > " &');
const r = await ouder('b2', { actie: 'beheer_democode', omschrijving: 'school A' });
ok(r.ok && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(r.democode), 'democode heeft de vorm van een koppelcode (8 tekens): ' + r.democode);
ok(Math.abs(r.tot - +plusDagen(NU, DEMO_DAGEN)) < 5000, 'democode is 30 dagen geldig');
const rij = (await q('select * from prive.democodes'))[0];
ok(rij.code_hash === await sha256(normaliseerKoppelcode(r.democode)) && !JSON.stringify(rij).includes(r.democode.replace('-', '')), 'alleen de hash van de code staat in de database');

// demopagina: code nakijken zonder te koppelen
const c1 = await app('rekenen', { actie: 'democheck', code: r.democode.toLowerCase() }, '10.6.6.6');
ok(c1.ok && c1.geldig === true && c1.dagen === DEMO_DAGEN, 'democheck: geldige code, 30 dagen');
ok((await q('select gebruikt from prive.democodes'))[0].gebruikt === 0, 'democheck telt niet als koppeling');
const c2 = await app('rekenen', { actie: 'democheck', code: 'ABCD-EFGH' }, '10.6.6.6');
ok(c2.ok && c2.geldig === false, 'democheck: onbekende code is niet geldig');

// koppelen in verschillende apps en op meerdere apparaten, vanaf één school-IP
const vakken = ['rekenen', 'taal', 'topo', 'typen', 'engels', 'lezen', 'geschiedenis', 'natuur', 'verkeer', 'burgerschap'];
const tokensApp = [];
for (const v of vakken) {
  const k = await app(v, { actie: 'koppel', code: r.democode.toLowerCase() }, '10.9.9.9');
  ok(k.ok && k.demo === true && k.toegang && k.toegang.ok && k.naam === 'Demo', `democode opent ${v}`);
  tokensApp.push({ v, id: k.id, code: k.code });
}
for (let i = 0; i < 15; i++) { const k = await app('rekenen', { actie: 'koppel', code: r.democode }, '10.9.9.9'); if (!k.ok) { ok(false, 'apparaat ' + i + ' van één school-IP: ' + k.fout); break; } }
ok(true, '25 keer koppelen vanaf één school-IP lukt (alleen fouten tellen mee voor de rem)');
ok((await q('select gebruikt from prive.democodes'))[0].gebruikt === 25, 'teller telt het aantal keer gekoppeld');
ok((await q('select count(distinct kind_id)::int n from public.apparaten'))[0].n === 25, 'elk apparaat een eigen proefleerling');

// oefenen: sync werkt met het apparaattoken
const t0 = tokensApp[0];
const s = await app('rekenen', { actie: 'sync2', id: t0.id, code: t0.code, staat: { niv: 3, upd: Date.now(), fb: { 'G01-a': { ld: 'G01', gegeven: 'mijn eigen tekst', keer: 2 } } } });
ok(s.ok && s.toegang.ok, 'oefenen met de democode wordt opgeslagen zolang de code geldig is');

// demoklas: met de democode ziet de schoolleider de proefleerlingen terug, genummerd en zonder namen
{
  const dk = await app('rekenen', { actie: 'demoklas', democode: r.democode });
  ok(dk.ok && dk.klas === 'Demoklas' && dk.leerlingen.length === 1 && dk.leerlingen[0].nr === 1 && dk.leerlingen[0].staat.niv === 3, 'demoklas toont de proefleerling die oefende, met nummer');
  ok(!/"naam"|"id"|token|code_hash|ouder/.test(JSON.stringify(dk.leerlingen)), 'demoklas geeft geen namen, tokens of accountgegevens');
  ok(dk.leerlingen[0].staat.fb && dk.leerlingen[0].staat.fb['G01-a'].keer === 2 && !/mijn eigen tekst/.test(JSON.stringify(dk)), 'demoklas laat getypte antwoorden weg, de telling blijft');
  const dt = await app('taal', { actie: 'demoklas', democode: r.democode });
  ok(dt.ok && dt.leerlingen.length === 0, 'demoklas per vak: in Taal nog niets geoefend');
  const fout = await app('rekenen', { actie: 'demoklas', democode: 'ABCD-EFGH' }, '10.6.6.6');
  ok(!fout.ok && fout.http === 404, 'onbekende democode geeft geen demoklas'); }

// lijst in beheer: geen codes, wel omschrijving en teller
const l = await ouder('b2', { actie: 'beheer_democodes' });
ok(l.ok && l.codes.length === 1 && l.codes[0].omschrijving === 'school A' && l.codes[0].gebruikt === 25 && !JSON.stringify(l).includes(r.democode), 'beheer ziet omschrijving en teller, niet de code');

// opvolgen: laatst geoefend, vakken en de volgende stap (dag 7 / dag 21)
const c0 = l.codes[0];
ok(c0.laatst && Math.abs(c0.laatst - Date.now()) < 60000, 'beheer ziet wanneer er voor het laatst geoefend is');
ok(c0.vakken.includes('Rekenen') && c0.vakken.includes('Begrijpend Lezen') && c0.vakken.length === 10, 'beheer ziet in welke vakken is gekeken: ' + c0.vakken.join(', '));
ok(c0.stap.dag === 0 && c0.stap.tekst === 'Opvolgen op dag 7 (over 7 dagen)', 'stap op dag 0: ' + c0.stap.tekst);
const leeg = await ouder('b2', { actie: 'beheer_democode', omschrijving: 'school B' });
NU = plusDagen(new Date(), 8);
const l8 = await ouder('b2', { actie: 'beheer_democodes' });
const a8 = l8.codes.find(c => c.omschrijving === 'school A'), b8 = l8.codes.find(c => c.omschrijving === 'school B');
ok(leeg.ok && a8.stap.tekst === 'Dag 7: vragen na het rondkijken', 'dag 8, code gebruikt: ' + a8.stap.tekst);
ok(b8.stap.tekst === 'Dag 7: herinnering, code nog niet gebruikt' && b8.laatst === null && b8.vakken.length === 0, 'dag 8, code niet gebruikt: ' + b8.stap.tekst);
NU = plusDagen(new Date(), 22);
const l22 = await ouder('b2', { actie: 'beheer_democodes' });
ok(l22.codes.every(c => c.stap.tekst === 'Dag 21: afspraak voorstellen'), 'dag 22: afspraak voorstellen');
ok(!JSON.stringify(l22).includes(r.democode) && !JSON.stringify(l22).includes(leeg.democode), 'ook met opvolgen staat de code nergens in de lijst');
NU = new Date();

// een oude koppellink (codes al gebruikt) is geen raadpoging: 11 vakken x 3 keer openen geeft geen rem, wel een duidelijke melding
{ const kid = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Papa', 'groep 6') returning id", [gewoon]))[0].id;
  await q("insert into prive.koppelcodes(hash, kind_id, app, verloopt, gebruikt) values ($1, $2, 'rekenen', now() + interval '7 days', now())", [await sha256('KLMNPQRS'), kid]);
  let rem = 0, melding = '';
  for (let i = 0; i < 33; i++) { const k = await app('rekenen', { actie: 'koppel', code: 'KLMN-PQRS' }, '10.8.8.8'); if (k.http === 429) rem++; else melding = k.fout || ''; }
  ok(rem === 0 && /al gebruikt/.test(melding), 'gebruikte koppelcode: geen rem, wel "al gebruikt" (' + melding + ')');
  await q("delete from prive.koppelcodes where kind_id = $1", [kid]); await q('delete from public.kinderen where id = $1', [kid]); }

// foute codes tellen wel voor de rem
let geremd = false;
for (let i = 0; i < 35; i++) { const k = await app('rekenen', { actie: 'koppel', code: 'ZZZZ-ZZZZ' }, '10.7.7.7'); if (k.http === 429) { geremd = true; break; } }
ok(geremd, 'na 30 foute codes van één IP: even wachten');

// na 30 dagen: code werkt niet meer, toegang dicht, en bij de volgende beheeractie wordt alles gewist
NU = plusDagen(new Date(), DEMO_DAGEN + 1);
const s2 = await app('rekenen', { actie: 'sync2', id: t0.id, code: t0.code, staat: { niv: 4, upd: Date.now() } });
ok(s2.ok && s2.toegang && s2.toegang.ok === false, 'na 30 dagen is de toegang dicht (geen coulance)');
const k2 = await appF(new Request('https://x.supabase.co/functions/v1/app?app=rekenen', { method: 'POST', headers: { origin: 'https://rekenenopniveau.nl', 'content-type': 'text/plain', 'x-forwarded-for': '10.3.3.3' }, body: JSON.stringify({ actie: 'koppel', code: r.democode }) }));
ok(!(await k2.json()).ok, 'verlopen democode koppelt niet meer');
ok(!(await app('rekenen', { actie: 'demoklas', democode: r.democode }, '10.5.5.5')).ok, 'verlopen democode geeft geen demoklas meer');
ok((await app('rekenen', { actie: 'democheck', code: r.democode }, '10.6.6.7')).geldig === false, 'democheck: verlopen code is niet geldig');
const l2 = await ouder('b2', { actie: 'beheer_democodes' });
ok(l2.ok && l2.gewist === 2 && l2.codes.length === 0, 'verlopen democodes zijn gewist');
ok((await q('select count(*)::int n from public.kinderen'))[0].n === 0 && (await q('select count(*)::int n from public.voortgang'))[0].n === 0 && (await q('select count(*)::int n from auth.users where id not in ($1,$2)', [S, gewoon]))[0].n === 0, 'proefleerlingen, voortgang en demo-account zijn weg');

// keurder van de app-winkels (thread 12, 1-1-2027): dezelfde democode, een jaar geldig, en in te trekken
{ NU = new Date();
  const kc = await ouder('b2', { actie: 'beheer_democode', soort: 'keurder' });
  ok(kc.ok && kc.keurder && kc.omschrijving === 'Keurder app-winkel' && Math.abs(kc.tot - +plusDagen(NU, KEURDER_DAGEN)) < 1000, 'keurderscode: een jaar geldig, omschrijving vanzelf');
  const sch = await ouder('b2', { actie: 'beheer_democode', omschrijving: 'school C' });
  NU = plusDagen(new Date(), 300);
  const kt = await app('typen', { actie: 'koppel', code: kc.democode }, '10.9.9.1');
  ok(kt.ok && kt.toegang && kt.toegang.ok, 'keurderscode werkt na 300 dagen nog, ook in Typen');
  const lk = await ouder('b2', { actie: 'beheer_democodes' });
  const rk = lk.codes.find(c => c.keurder);
  ok(lk.codes.length === 1 && rk && rk.id && !JSON.stringify(lk).includes(kc.democode), 'na 300 dagen: de schoolcode is gewist, de keurderscode staat er nog (zonder de code)');
  ok(!sch.keurder && !(await ouder('o', { actie: 'beheer_democode_intrekken', id: rk.id })).ok, 'een gewone ouder trekt geen democode in');
  ok(!(await ouder('b2', { actie: 'beheer_democode_intrekken', id: 'x' })).ok, 'intrekken met een onbekende id geeft een fout');
  const weg = await ouder('b2', { actie: 'beheer_democode_intrekken', id: rk.id });
  ok(weg.ok && weg.codes.length === 0, 'intrekken: de code staat niet meer in de lijst');
  ok(!(await app('rekenen', { actie: 'koppel', code: kc.democode }, '10.9.9.2')).ok, 'ingetrokken keurderscode koppelt niet meer');
  const sk = await app('typen', { actie: 'sync2', id: kt.id, code: kt.code, staat: { upd: Date.now() } });
  ok(!sk.ok || (sk.toegang && sk.toegang.ok === false), 'ingetrokken: een gekoppeld apparaat heeft geen toegang meer');
  ok((await q('select count(*)::int n from auth.users where id not in ($1,$2)', [S, gewoon]))[0].n === 0, 'ingetrokken: het demo-account is gewist');
  NU = new Date(); }

console.log(`\ndemocodetest: ${goed} goed, ${fouten} fout`);
process.exit(fouten ? 1 : 0);
