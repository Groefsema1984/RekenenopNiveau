// Test van het cadeau-abonnement (Sander 11-12): een jaar Compleet voor één kind, gekocht zonder account.
// Echte database (PGlite) met de echte migraties en de echte serverlogica; Mollie nagebootst.
import { maakDb } from './testdb.mjs';
import { ouderHandler, webhookHandler } from '../supabase/functions/_shared/handlers.js';
import { VOORWAARDEN_VERSIE, CADEAU, isCadeaucode, normaliseerCadeaucode } from '../supabase/functions/_shared/regels.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);
const { q, db } = await maakDb();
let NU = new Date('2026-12-15T12:00:00Z');
const M = { betalingen: {}, n: 0, terug: [], gestopt: [] };
const mollie = {
  testmodus: true,
  async maakBetaling(b) { const id = 'tr_cad' + String(++M.n).padStart(6, '0'); M.betalingen[id] = Object.assign({ id, status: 'open' }, b); return Object.assign({ _links: { checkout: { href: 'https://www.mollie.com/checkout/' + id } } }, M.betalingen[id]); },
  async betaling(id) { if (!M.betalingen[id]) { const e = new Error('404'); e.status = 404; throw e; } return JSON.parse(JSON.stringify(M.betalingen[id])); },
  async terugbetalen(id, bedrag) { M.terug.push([id, bedrag]); return {}; },
  async stopAbonnement(klant, id) { M.gestopt.push(id); return null; },
  async wijzigAbonnement() { return {}; },
};
const tokens = {};
const deps = { db, mollie, nu: () => NU, async wie(t) { return tokens[t] || null; },
  cfg: { site: 'https://op-niveau.nl', webhookUrl: 'https://x/functions/v1/mollie-webhook', origins: ['https://op-niveau.nl'], emailSleutel: 'test-sleutel-1234567890' } };
const F = ouderHandler(deps), H = webhookHandler(deps);
let ipTeller = 1;
const ouder = async (t, body, ipAdres = '10.0.0.' + ipTeller) => { const r = await F(new Request('https://x/functions/v1/ouder', { method: 'POST', headers: Object.assign({ origin: 'https://op-niveau.nl', 'content-type': 'application/json', 'x-forwarded-for': ipAdres }, t ? { authorization: 'Bearer ' + t } : {}), body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
const hook = id => H(new Request('https://x/functions/v1/mollie-webhook', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'id=' + id }));
async function account(naam, kinderen = 1) {
  const id = (await q('insert into auth.users(email) values ($1) returning id', [naam + '@a.op-niveau.invalid']))[0].id;
  tokens[naam] = { id, email: naam + '@a.op-niveau.invalid' };
  await q('insert into public.ouders(id) values ($1) on conflict do nothing', [id]);
  for (let i = 0; i < kinderen; i++) await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, $2, 'groep 5')", [id, naam + i]);
  return id;
}
async function koopEnBetaal() {
  const r = await ouder(null, { actie: 'cadeau_kopen', akkoord: VOORWAARDEN_VERSIE });
  const p = Object.values(M.betalingen).at(-1);
  Object.assign(M.betalingen[p.id], { status: 'paid', paidAt: NU.toISOString(), amountRefunded: { value: '0.00', currency: 'EUR' } });
  await hook(p.id);
  return Object.assign(await ouder(null, { actie: 'cadeau_ophalen', geheim: r.geheim }), { geheim: r.geheim, mollie: p.id });
}

// ---------- kopen zonder account ----------
let r = await ouder(null, { actie: 'cadeau_kopen' }); gelijk(r.http, 400, 'zonder akkoord voorwaarden: geweigerd');
r = await ouder(null, { actie: 'cadeau_kopen', akkoord: VOORWAARDEN_VERSIE, bedrag: '0.01' });
const p1 = Object.values(M.betalingen).at(-1);
ok(r.ok && r.betaalUrl.startsWith('https://www.mollie.com/') && /^gz_/.test(r.geheim), 'kopen zonder account: betaallink en een geheim voor de koper');
gelijk([p1.amount.value, p1.method, p1.sequenceType, p1.metadata.soort, p1.redirectUrl, p1.customerId], ['49.00', 'ideal', 'oneoff', 'cadeau', 'https://op-niveau.nl/cadeau.html?betaling=terug', undefined], 'eenmalige iDEAL-betaling van €49 zonder Mollie-klant, terug naar cadeau.html');
gelijk(CADEAU.bedrag, '49.00', 'cadeauprijs = Compleet per jaar');
const g1 = r.geheim;
let o = await ouder(null, { actie: 'cadeau_ophalen', geheim: g1 });
gelijk([o.status, o.code], ['open', undefined], 'nog niet betaald: geen code');
gelijk((await ouder(null, { actie: 'cadeau_ophalen', geheim: 'gz_' + 'x'.repeat(43) })).http, 404, 'onbekend geheim: 404');
ok(!JSON.stringify(await q('select * from prive.cadeaus')).includes(g1), 'het geheim staat niet in de database (alleen een hash)');

// ---------- betaald ----------
Object.assign(M.betalingen[p1.id], { status: 'paid', paidAt: NU.toISOString() });
o = await ouder(null, { actie: 'cadeau_ophalen', geheim: g1 });   // zonder webhook: ophalen kijkt zelf bij Mollie
ok(o.status === 'betaald' && isCadeaucode(o.code) && /^OPN-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(o.code), 'betaald: cadeaucode OPN-XXXX-XXXX-XXXX');
gelijk([o.geldigTot.slice(0, 10), o.herroepenTot.slice(0, 10)], ['2028-12-15', '2026-12-29'], 'code 24 maanden in te wisselen (wettelijk minimum cadeaubon), 14 dagen bedenktijd');
await hook(p1.id); await hook(p1.id);
gelijk((await q("select count(*)::int n from public.logboek where soort = 'cadeau_betaald'"))[0].n, 1, 'webhook vaker: één keer verwerkt');
const code1 = o.code;
ok(!JSON.stringify(await q('select * from prive.cadeaus')).includes(normaliseerCadeaucode(code1)), 'de code staat niet leesbaar in de database');
gelijk((await ouder(null, { actie: 'cadeau_ophalen', geheim: g1 })).code, code1, 'de koper kan de code later opnieuw ophalen');

// ---------- inwisselen ----------
const A = await account('anna', 2), B = await account('bram', 1), C = await account('cas', 0);
r = await ouder('bram', { actie: 'cadeau_inwisselen', code: code1 }); gelijk(r.http, 400, 'inwisselen zonder akkoord voorwaarden: geweigerd');
r = await ouder('bram', { actie: 'cadeau_inwisselen', code: 'OPN-AAAA-BBBB-CCCC', akkoord: VOORWAARDEN_VERSIE }); gelijk(r.http, 403, 'verkeerde code: 403');
r = await ouder('anna', { actie: 'cadeau_inwisselen', code: code1, akkoord: VOORWAARDEN_VERSIE }); gelijk(r.http, 409, 'account met twee kinderen: geweigerd (cadeau is voor één kind)');
r = await ouder('bram', { actie: 'cadeau_inwisselen', code: code1.toLowerCase().replace(/-/g, ' '), akkoord: VOORWAARDEN_VERSIE });
ok(r.ok && r.cadeau.tot.slice(0, 10) === '2027-12-15', 'inwisselen (ook met kleine letters en spaties): Compleet tot 15-12-2027');
let s = await ouder('bram', { actie: 'status' });
gelijk([s.abonnement.pakket, s.abonnement.plan, s.abonnement.status, s.abonnement.bedrag, s.cadeau && s.cadeau.tot.slice(0, 10), s.toegang.ok], ['compleet', 'jaar', 'actief', null, '2027-12-15', true], 'status: Compleet, geen bedrag, cadeau tot 15-12-2027');
gelijk(s.gratis, false, 'cadeau is geen gratis account (portaal toont het cadeau)');
const kindB = (await q('select id from public.kinderen where ouder_id = $1', [B]))[0].id;
for (const app of ['rekenen', 'engels', 'lezen']) ok((await ouder('bram', { actie: 'koppelcode', kind: kindB, app })).ok, 'cadeau: koppelcode voor ' + app);
r = await ouder('bram', { actie: 'kind_toevoegen', bijnaam: 'Tweede', groep: 'groep 3' }); gelijk(r.http, 409, 'tweede kind toevoegen: geweigerd (cadeau is voor één kind)');
r = await ouder('bram', { actie: 'cadeau_inwisselen', code: code1, akkoord: VOORWAARDEN_VERSIE }); gelijk(r.http, 409, 'zelfde code nog eens: al ingewisseld');
r = await ouder('cas', { actie: 'cadeau_inwisselen', code: code1, akkoord: VOORWAARDEN_VERSIE }); gelijk(r.http, 409, 'code in een ander account: al gebruikt');
o = await ouder(null, { actie: 'cadeau_ophalen', geheim: g1 });
gelijk([o.status, o.ingewisseld, o.herroepenTot], ['ingewisseld', true, undefined], 'koper ziet dat het cadeau is ingewisseld; terugdraaien kan niet meer');
gelijk((await ouder(null, { actie: 'cadeau_herroepen', geheim: g1, bevestig: true })).http, 409, 'ingewisselde code terugdraaien: geweigerd');

// ---------- koper bedenkt zich binnen 14 dagen ----------
const c2 = await koopEnBetaal();
gelijk((await ouder(null, { actie: 'cadeau_herroepen', geheim: c2.geheim })).http, 400, 'terugdraaien zonder bevestiging: geweigerd');
r = await ouder(null, { actie: 'cadeau_herroepen', geheim: c2.geheim, bevestig: true });
gelijk([r.status, r.terugbetaald, M.terug.at(-1)], ['herroepen', '49.00', [c2.mollie, '49.00']], 'terugdraaien: €49 terug via Mollie');
r = await ouder('cas', { actie: 'cadeau_inwisselen', code: c2.code, akkoord: VOORWAARDEN_VERSIE }); gelijk(r.http, 409, 'teruggedraaide code is niet meer geldig');
Object.assign(M.betalingen[c2.mollie], { amountRefunded: { value: '49.00', currency: 'EUR' } }); await hook(c2.mollie);
gelijk((await q('select status from prive.cadeaus where mollie_id = $1', [c2.mollie]))[0].status, 'herroepen', 'webhook na de terugbetaling: blijft herroepen');
{ const o2 = await ouder(null, { actie: 'cadeau_ophalen', geheim: c2.geheim }); gelijk([o2.status, !!(o2.herroepen && o2.herroepen.op), o2.herroepen && o2.herroepen.terugbetaald, o2.code], ['herroepen', true, '49.00', undefined], 'koper ziet later nog het ontvangstbewijs, zonder code'); }

// ---------- na 14 dagen geen terugdraaien ----------
const c3 = await koopEnBetaal();
NU = new Date('2026-12-30T12:00:00Z');
gelijk((await ouder(null, { actie: 'cadeau_herroepen', geheim: c3.geheim, bevestig: true })).http, 409, 'na 14 dagen: terugdraaien kan niet');

// ---------- lopend betaald abonnement: geen cadeau; in de proefweek wel (incasso stopt) ----------
const D = await account('daan', 1), E = await account('eva', 1);
await q("update public.ouders set mollie_klant = 'cst_d' where id = $1", [D]); await q("update public.ouders set mollie_klant = 'cst_e' where id = $1", [E]);
await q("insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot, mollie_abonnement, bedrag) values ($1, 'rekenen', 'maand', 'actief', $2, 'sub_d', '3.95')", [D, '2027-01-20T00:00:00Z']);
await q("insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot, proef_eind, mollie_abonnement, bedrag) values ($1, 'compleet', 'maand', 'proef', $2, $2, 'sub_e', '7.95')", [E, '2027-01-03T00:00:00Z']);
r = await ouder('daan', { actie: 'cadeau_inwisselen', code: c3.code, akkoord: VOORWAARDEN_VERSIE }); gelijk(r.http, 409, 'betaald abonnement loopt: cadeau geweigerd (mail ons)');
r = await ouder('eva', { actie: 'cadeau_inwisselen', code: c3.code, akkoord: VOORWAARDEN_VERSIE });
ok(r.ok && M.gestopt.includes('sub_e'), 'in de proefweek: cadeau ingewisseld en de incasso na de proef gestopt');
s = await ouder('eva', { actie: 'status' });
gelijk([s.abonnement.status, s.abonnement.pakket, s.cadeau.tot.slice(0, 10)], ['actief', 'compleet', '2027-12-30'], 'proefweek wordt cadeaujaar');

// ---------- terugboeking na inwisselen: toegang stopt ----------
Object.assign(M.betalingen[c3.mollie], { amountChargedBack: { value: '49.00', currency: 'EUR' } }); await hook(c3.mollie);
s = await ouder('eva', { actie: 'status' });
gelijk([s.toegang.ok, s.cadeau], [false, null], 'teruggeboekt na inwisselen: toegang stopt');

// ---------- verlopen code ----------
const c4 = await koopEnBetaal();
NU = new Date('2029-01-01T12:00:00Z');
r = await ouder('cas', { actie: 'cadeau_inwisselen', code: c4.code, akkoord: VOORWAARDEN_VERSIE }); gelijk(r.http, 409, 'na 24 maanden: code verlopen');

// ---------- na het cadeaujaar stopt het vanzelf ----------
s = await ouder('bram', { actie: 'status' });
gelijk([s.toegang.ok, s.cadeau, s.proefMogelijk], [false, null, false], 'na het cadeaujaar: geen toegang meer, geen nieuwe proefweek, niets afgeschreven');
gelijk(s.gratis, false, 'na het cadeaujaar: niet als gratis account getoond (portaal biedt een abonnement aan)');
ok(!Object.values(M.betalingen).some(b => b.sequenceType === 'recurring' || b.customerId), 'cadeau maakt nooit een incasso of Mollie-klant aan');

// ---------- rem op raden ----------
NU = new Date('2028-01-02T12:00:00Z');
let geblokt = false;
for (let i = 0; i < 12; i++) { const x = await ouder('cas', { actie: 'cadeau_inwisselen', code: 'OPN-AAAA-BBBB-CCC' + 'DEFGH'[i % 5], akkoord: VOORWAARDEN_VERSIE }, '10.9.9.9'); if (x.http === 429) geblokt = true; }
ok(geblokt, 'veel foute codes: rem (429)');

console.log(`Cadeau: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
