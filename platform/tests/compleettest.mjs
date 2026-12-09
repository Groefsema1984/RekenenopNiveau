// Test van het pakket Compleet (Rekenen, Taal, Topo en Typen): alleen per jaar, €49, Typen meteen open.
// Echte database (PGlite) met de echte migraties en de echte serverlogica; Mollie nagebootst.
import { maakDb } from './testdb.mjs';
import { ouderHandler, appHandler } from '../supabase/functions/_shared/handlers.js';
import { pakketUitApps, tarief, VOORWAARDEN_VERSIE } from '../supabase/functions/_shared/regels.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);
const { q, db } = await maakDb();
const DAG = 864e5;
let NU = new Date('2027-01-10T12:00:00Z');
const M = { abonnementen: {}, betalingen: {}, n: 0 };
const mollie = {
  testmodus: true,
  async maakKlant() { return { id: 'cst_c' + (++M.n) }; },
  async wijzigAbonnement(k, id, w) { M.abonnementen[id] = Object.assign(M.abonnementen[id] || {}, w); return M.abonnementen[id]; },
  async maakBetaling(b) { const id = 'tr_c' + String(++M.n).padStart(6, '0'); M.betalingen[id] = Object.assign({ id, status: 'open' }, b); return Object.assign({ _links: { checkout: { href: 'https://www.mollie.com/checkout/' + id } } }, M.betalingen[id]); },
  async betaling(id) { return JSON.parse(JSON.stringify(M.betalingen[id])); },
  async stopAbonnement() { return null; },
};
const tokens = {};
const deps = { db, mollie, nu: () => NU, async wie(t) { return tokens[t] || null; },
  cfg: { site: 'https://op-niveau.nl', webhookUrl: 'https://x/functions/v1/mollie-webhook', origins: ['https://op-niveau.nl', 'https://typenopniveau.nl'], appTypen: 'https://typenopniveau.nl', emailSleutel: 'test-sleutel-1234567890' } };
const F = ouderHandler(deps), A = appHandler(deps);
const ouder = async (t, body) => { const r = await F(new Request('https://x/functions/v1/ouder', { method: 'POST', headers: { authorization: 'Bearer ' + t, origin: 'https://op-niveau.nl', 'content-type': 'application/json' }, body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
const app = async (naam, body) => { const r = await A(new Request('https://x/functions/v1/app?app=' + naam, { method: 'POST', headers: { origin: 'https://typenopniveau.nl', 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': '10.1.1.2' }, body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
const ab = async id => (await q('select * from public.abonnementen where ouder_id = $1', [id]))[0];

// ---------- regels ----------
gelijk(pakketUitApps(['rekenen', 'taal', 'topo', 'typen'], 'jaar'), { pakket: 'compleet', extra: [] }, 'per jaar: alle vier = Compleet');
gelijk(pakketUitApps(['rekenen', 'taal', 'topo', 'typen'], 'maand').pakket, 'compleet', 'per maand: ook Compleet (Sander 9-12)');
gelijk(pakketUitApps(['rekenen', 'taal', 'topo'], 'jaar'), { pakket: 'compleet', extra: [] }, 'Rekenen + Taal + Topo is Compleet');
gelijk([pakketUitApps(['taal']), pakketUitApps(['engels'])], [{ pakket: 'taal', extra: [] }, { pakket: 'engels', extra: [] }], 'één vak: dat vak los');
ok(['rekenen', 'taal', 'topo', 'engels', 'lezen', 'typen', 'geschiedenis', 'natuur', 'verkeer', 'burgerschap', 'woordjes'].every(a => tarief('compleet', 'maand').apps.includes(a)), 'Compleet: alle vakken, ook de vakken die nog komen');
gelijk([tarief('compleet', 'maand', 1).bedrag, tarief('compleet', 'maand', 2).bedrag, tarief('compleet', 'jaar', 1).bedrag, tarief('compleet', 'jaar', 2).bedrag], ['7.95', '14.31', '49.00', '88.20'], 'Compleet: €7,95 per maand of €49 per jaar, 2e kind 20% korting');

// ---------- starten ----------
let n = 0;
async function nieuweOuder() {
  const t = 'c' + (++n), id = (await q('insert into auth.users(email) values ($1) returning id', [t + '@voorbeeld.nl']))[0].id;
  tokens[t] = { id, email: t + '@voorbeeld.nl' };
  const kind = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Kim', 'groep 6') returning id", [id]))[0].id;
  return { t, id, kind };
}
const O = await nieuweOuder();
let r = await ouder(O.t, { actie: 'start', pakket: 'compleet', plan: 'maand', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
ok(r.ok && r.betaalUrl, 'Compleet per maand starten: betaallink');
gelijk(Object.values(M.betalingen).at(-1).metadata.plan, 'maand', 'betaling voor Compleet per maand');
await q('delete from public.abonnementen where ouder_id = $1', [O.id]);
r = await ouder(O.t, { actie: 'start', pakket: 'compleet', plan: 'jaar', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
ok(r.ok && r.betaalUrl, 'Compleet per jaar starten: betaallink');
const p = Object.values(M.betalingen).at(-1);
gelijk([p.metadata.pakket, p.metadata.plan], ['compleet', 'jaar'], 'betaling voor Compleet per jaar');

// ---------- lopend abonnement: Typen meteen open (Sander 4-12) ----------
await q("update public.abonnementen set status = 'actief', betaald_tot = $2, mollie_abonnement = 'sub_c1', bedrag = '49.00' where ouder_id = $1", [O.id, new Date(+NU + 365 * DAG).toISOString()]);
await q("update public.ouders set mollie_klant = 'cst_x' where id = $1", [O.id]);
await q('update public.betalingen set aangemaakt = $2 where ouder_id = $1', [O.id, NU.toISOString()]);
M.abonnementen.sub_c1 = { amount: { currency: 'EUR', value: '49.00' }, interval: '12 months' };
let s = await ouder(O.t, { actie: 'status' });
gelijk(s.typenVanaf, null, 'status: Typen in Compleet meteen open');
r = await ouder(O.t, { actie: 'koppelcode', kind: O.kind, app: 'typen' }); ok(r.ok, 'Typen in Compleet meteen te koppelen');
r = await ouder(O.t, { actie: 'koppelcode', kind: O.kind, app: 'topo' }); ok(r.ok, 'Topo meteen te koppelen');
NU = new Date('2027-01-24T13:00:00Z');
r = await ouder(O.t, { actie: 'koppelcode', kind: O.kind, app: 'typen' }); ok(r.ok, 'na 14 dagen nog steeds: koppelcode voor Typen');
const k = await app('typen', { actie: 'koppel', code: r.code }); ok(k.ok && k.toegang.ok, 'Typen-app: toegang');

// ---------- wijzigen ----------
r = await ouder(O.t, { actie: 'apps', apps: ['taal'] });
const w = (await ab(O.id)).wijziging;
gelijk([r.http, w && w.pakket, w && w.extra], [200, 'taal', []], 'Compleet naar één vak: volgend jaar alleen Taal');
r = await ouder(O.t, { actie: 'apps', apps: ['rekenen', 'taal', 'topo', 'engels', 'lezen', 'typen'] }); gelijk([r.http, (await ab(O.id)).wijziging], [200, null], 'toch weer Compleet: wijziging vervalt');
r = await ouder(O.t, { actie: 'termijn', plan: 'maand' }); gelijk([r.http, M.abonnementen.sub_c1.amount.value], [200, '7.95'], 'Compleet naar per maand: volgende keer €7,95');

// van Rekenen + Taal + Topo per jaar naar Compleet
const B = await nieuweOuder();
await q("insert into public.ouders(id, mollie_klant) values ($1,'cst_b') on conflict (id) do update set mollie_klant = 'cst_b'", [B.id]);
await q("insert into public.abonnementen(ouder_id, pakket, extra, plan, status, betaald_tot, mollie_abonnement, bedrag, mandaat) values ($1,'combi','{topo}','jaar','actief',$2,'sub_b','45.00','mdt_1')", [B.id, new Date(+NU + 200 * DAG).toISOString()]);
M.abonnementen.sub_b = { amount: { currency: 'EUR', value: '45.00' }, interval: '12 months' };
r = await ouder(B.t, { actie: 'apps', apps: ['rekenen', 'taal', 'topo', 'typen'] });
gelijk([r.http, (await ab(B.id)).pakket, M.abonnementen.sub_b.amount.value], [200, 'compleet', '49.00'], 'Typen erbij per jaar: Compleet, volgend jaar €49');

console.log(`\nCompleet: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
