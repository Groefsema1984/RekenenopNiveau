// Test van de losse aankoop (typcursus €39, 2 jaar): kopen, webhook, toegang, koppelen, terugboeken.
// Echte database (PGlite) met de echte migraties en de echte serverlogica; Mollie nagebootst.
import { maakDb } from './testdb.mjs';
import { ouderHandler, webhookHandler, appHandler } from '../supabase/functions/_shared/handlers.js';
import { VOORWAARDEN_VERSIE } from '../supabase/functions/_shared/regels.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);
const { q, db } = await maakDb();
const DAG = 864e5;
let NU = new Date('2027-01-10T12:00:00Z');
const M = { betalingen: {}, n: 0 };
const mollie = {
  testmodus: true,
  async maakBetaling(b) { const id = 'tr_koop' + String(++M.n).padStart(6, '0'); M.betalingen[id] = Object.assign({ id, status: 'open' }, b); return Object.assign({ _links: { checkout: { href: 'https://www.mollie.com/checkout/' + id } } }, M.betalingen[id]); },
  async betaling(id) { return JSON.parse(JSON.stringify(M.betalingen[id])); },
  async wijzigAbonnement() { return {}; },
};
const tokens = {};
const deps = { db, mollie, nu: () => NU, async wie(t) { return tokens[t] || null; },
  cfg: { site: 'https://op-niveau.nl', webhookUrl: 'https://x/functions/v1/mollie-webhook', origins: ['https://op-niveau.nl', 'https://typenopniveau.nl'], appTypen: 'https://typenopniveau.nl', emailSleutel: 'test-sleutel-1234567890' } };
const F = ouderHandler(deps), H = webhookHandler(deps), A = appHandler(deps);
const ouder = async (t, body) => { const r = await F(new Request('https://x/functions/v1/ouder', { method: 'POST', headers: { authorization: 'Bearer ' + t, origin: 'https://op-niveau.nl', 'content-type': 'application/json' }, body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
const app = async (naam, body) => { const r = await A(new Request('https://x/functions/v1/app?app=' + naam, { method: 'POST', headers: { origin: 'https://typenopniveau.nl', 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': '10.1.1.1' }, body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
const hook = id => H(new Request('https://x/functions/v1/mollie-webhook', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'id=' + id }));

const t = 'tK', id = (await q("insert into auth.users(email) values ('k@voorbeeld.nl') returning id"))[0].id;
tokens[t] = { id, email: 'k@voorbeeld.nl' };
const kolom = (await q("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'kinderen' and column_name in ('naam','bijnaam')"))[0].column_name;
const kind = (await q(`insert into public.kinderen(ouder_id, ${kolom}, groep) values ($1, 'Kim', 'groep 6') returning id`, [id]))[0].id;

// ---------- zonder aankoop: geen toegang ----------
let s = await ouder(t, { actie: 'status' });
gelijk([s.aankopen, s.prijzen.aankopen.typen.bedrag], [[], '39.00'], 'status: nog geen aankoop, prijs €39');
let r = await ouder(t, { actie: 'koppelcode', kind, app: 'typen' }); gelijk(r.http, 402, 'zonder aankoop geen koppelcode voor Typen');

// ---------- kopen: voorwaarden en afstand bedenktijd verplicht ----------
r = await ouder(t, { actie: 'kopen', product: 'typen', akkoord: VOORWAARDEN_VERSIE }); gelijk(r.http, 400, 'zonder afstand van de bedenktijd: geweigerd');
r = await ouder(t, { actie: 'kopen', product: 'typen', afstand: true }); gelijk(r.http, 400, 'zonder akkoord voorwaarden: geweigerd');
r = await ouder(t, { actie: 'kopen', product: 'schaak', akkoord: VOORWAARDEN_VERSIE, afstand: true }); gelijk(r.http, 400, 'onbekend product geweigerd');
r = await ouder(t, { actie: 'kopen', product: 'typen', akkoord: VOORWAARDEN_VERSIE, afstand: true, bedrag: '0.01' });
const p = Object.values(M.betalingen).at(-1);
ok(r.ok && r.betaalUrl.startsWith('https://www.mollie.com/'), 'kopen geeft een betaallink');
gelijk([p.amount.value, p.method, p.sequenceType, p.metadata.soort, p.metadata.product], ['39.00', 'ideal', 'oneoff', 'aankoop', 'typen'], 'eenmalige iDEAL-betaling van €39 (bedrag van de server, niet van de ouder)');
ok((await q("select count(*)::int n from public.logboek where soort = 'kopen' and details->>'afstand_bedenktijd' = 'true'"))[0].n === 1, 'afstand van de bedenktijd vastgelegd');
// nog niet betaald: geen toegang
r = await ouder(t, { actie: 'koppelcode', kind, app: 'typen' }); gelijk(r.http, 402, 'betaling open: nog geen toegang');

// ---------- betaald: 2 jaar toegang ----------
Object.assign(M.betalingen[p.id], { status: 'paid', paidAt: NU.toISOString() });
await hook(p.id); await hook(p.id);
s = await ouder(t, { actie: 'status' });
gelijk([s.aankopen.length, s.aankopen[0].product, s.aankopen[0].tot.slice(0, 10)], [1, 'typen', '2029-01-10'], 'betaald: Typen tot 10 januari 2029');
gelijk((await q("select count(*)::int n from public.logboek where soort = 'gekocht'"))[0].n, 1, 'webhook twee keer: één keer gelogd');
r = await ouder(t, { actie: 'koppelcode', kind, app: 'typen' });
ok(r.ok && r.link === 'https://typenopniveau.nl?koppel=' + r.code, 'koppelcode en link voor Typen');
let k = await app('typen', { actie: 'koppel', code: r.code });
ok(k.ok && k.toegang.ok && new Date(k.toegang.tot).toISOString().slice(0, 10) === '2029-01-10', 'app: gekoppeld, toegang tot 10 januari 2029');
r = await ouder(t, { actie: 'koppelcode', kind, app: 'rekenen' }); gelijk(r.http, 402, 'aankoop Typen geeft geen toegang tot Rekenen');
r = await ouder(t, { actie: 'kopen', product: 'typen', akkoord: VOORWAARDEN_VERSIE, afstand: true }); gelijk(r.http, 409, 'al gekocht: niet nog eens kopen');
const tok = k.code;
k = await app('typen', { actie: 'sync2', id: kind, code: tok, staat: { upd: 1 } }); ok(k.ok && k.toegang.ok, 'app: opslaan met toegang');

// ---------- na 2 jaar: dicht ----------
NU = new Date('2029-01-11T12:00:00Z');
k = await app('typen', { actie: 'sync2', id: kind, code: tok, staat: { upd: 2 } }); ok(k.ok && !k.toegang.ok, 'na 2 jaar: geen toegang meer');
s = await ouder(t, { actie: 'status' }); gelijk(s.aankopen, [], 'na 2 jaar: geen actieve aankoop');
NU = new Date('2027-01-12T12:00:00Z');

// ---------- teruggeboekt: dicht ----------
Object.assign(M.betalingen[p.id], { amountChargedBack: { currency: 'EUR', value: '39.00' } });
await hook(p.id);
k = await app('typen', { actie: 'sync2', id: kind, code: tok, staat: { upd: 3 } }); ok(k.ok && !k.toegang.ok, 'teruggeboekt: geen toegang meer');

console.log(`\nAankoop: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
