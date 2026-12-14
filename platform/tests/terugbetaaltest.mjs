// Test van automatisch terugbetalen: herroepen binnen 14 dagen, opzeggen na een jaarverlenging, incasso na herroepen.
// Echte database (PGlite) met de echte migraties en de echte serverlogica; Mollie nagebootst.
import { maakDb } from './testdb.mjs';
import { ouderHandler, webhookHandler } from '../supabase/functions/_shared/handlers.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);
const { q, db } = await maakDb();
const DAG = 864e5;
let NU = new Date('2027-01-10T12:00:00Z');
const M = { terug: [], gestopt: [], betalingen: {} };
const mollie = {
  testmodus: true,
  async stopAbonnement(k, id) { M.gestopt.push(id); return null; },
  async trekMandaatIn() { return null; },
  async terugbetalen(betaling, bedrag, omschrijving, sleutel) { if (M.terug.some(t => t.sleutel === sleutel)) return {}; M.terug.push({ betaling, bedrag, omschrijving, sleutel }); return {}; },
  async betaling(id) { return JSON.parse(JSON.stringify(M.betalingen[id])); },
  async wijzigAbonnement() { return {}; },
};
const tokens = {};
const deps = { db, mollie, nu: () => NU, async wie(t) { return tokens[t] || null; },
  cfg: { site: 'https://op-niveau.nl', webhookUrl: 'https://x/functions/v1/mollie-webhook', origins: ['https://op-niveau.nl'], emailSleutel: 'test-sleutel-1234567890' } };
const F = ouderHandler(deps), H = webhookHandler(deps);
const ouder = async (t, body) => { const r = await F(new Request('https://x/functions/v1/ouder', { method: 'POST', headers: { authorization: 'Bearer ' + t, origin: 'https://op-niveau.nl', 'content-type': 'application/json' }, body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
const hook = id => H(new Request('https://x/functions/v1/mollie-webhook', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'id=' + id }));
const ab = async id => (await q('select * from public.abonnementen where ouder_id = $1', [id]))[0];
const terugOp = async id => ((await q('select terugbetaald from public.betalingen where mollie_id = $1', [id]))[0] || { terugbetaald: 'GEEN RIJ ' + id }).terugbetaald;

let n = 0;
async function nieuweOuder({ plan = 'maand', aangemeld, status = 'actief', tot, betalingen = [] }) {
  const t = 't' + (++n), id = (await q('insert into auth.users(email) values ($1) returning id', [t + '@voorbeeld.nl']))[0].id;
  tokens[t] = { id, email: t + '@voorbeeld.nl' };
  await q('insert into public.ouders(id, mollie_klant) values ($1,$2) on conflict (id) do update set mollie_klant = $2', [id, 'cst_' + t]);
  await q("insert into public.abonnementen(ouder_id, pakket, plan, status, betaald_tot, mollie_abonnement, bedrag) values ($1,'combi',$2,$3,$4,$5,'5.95')", [id, plan, status, tot.toISOString(), 'sub_' + t]);
  await q("insert into public.betalingen(mollie_id, ouder_id, soort, plan, bedrag, status, aangemaakt, betaald_op, verwerkt) values ($1,$2,'proef',$3,'0.01','paid',$4,$4,true)", ['tr_proef' + t, id, plan, aangemeld.toISOString()]);
  for (const [i, b] of betalingen.entries()) await q("insert into public.betalingen(mollie_id, ouder_id, soort, plan, bedrag, status, aangemaakt, betaald_op, verwerkt) values ($1,$2,'termijn',$3,$4,'paid',$5,$5,true)", [`tr_${t}x${i}`, id, plan, b.bedrag, b.op.toISOString()]);
  return { t, id };
}

// ---------- 1. herroepen in de proefweek: niets terug, toegang dicht ----------
const A = await nieuweOuder({ aangemeld: new Date(+NU - 3 * DAG), status: 'proef', tot: new Date(+NU + 4 * DAG) });
let s = await ouder(A.t, { actie: 'status' });
ok(s.herroepenTot && +new Date(s.herroepenTot) === +NU - 3 * DAG + 14 * DAG, 'status: herroepen kan tot 14 dagen na aanmelden');
gelijk((await ouder(A.t, { actie: 'herroepen' })).http, 400, 'zonder bevestiging geweigerd');
let r = await ouder(A.t, { actie: 'herroepen', bevestig: true });
gelijk([r.http, r.terugbetaald, (await ab(A.id)).status], [200, '0.01', 'beeindigd'], 'proefweek: herroepen, de €0,01 terug');
ok(+new Date((await ab(A.id)).betaald_tot) <= +NU, 'toegang direct dicht');
ok(M.gestopt.includes('sub_' + A.t), 'incasso bij Mollie gestopt');
gelijk(M.terug.length, 1, 'alleen de €0,01-controle terug');
ok(!(await ouder(A.t, { actie: 'status' })).herroepenTot, 'na herroepen geen knop meer');
{ const h = (await ouder(A.t, { actie: 'status' })).herroepen; gelijk([!!(h && h.op), h && h.terugbetaald], [true, '0.01'], 'na herroepen: ontvangstbewijs blijft in de status (tijd en bedrag)'); }

// ---------- 2. herroepen op dag 10, maand betaald op dag 7: rest naar rato terug ----------
const B = await nieuweOuder({ aangemeld: new Date(+NU - 10 * DAG), tot: new Date(+NU + 27 * DAG), betalingen: [{ bedrag: '5.95', op: new Date(+NU - 3 * DAG) }] });
r = await ouder(B.t, { actie: 'herroepen', bevestig: true });
const maand = +new Date('2027-02-07T12:00:00Z') - +new Date('2027-01-07T12:00:00Z');
const verwacht = (Math.floor(595 * (maand - 3 * DAG) / maand) / 100).toFixed(2);
gelijk([r.terugbetaald, M.terug.at(-1).bedrag, await terugOp('tr_' + B.t + 'x0')], [(Number(verwacht) + 0.01).toFixed(2), verwacht, verwacht], 'dag 10: naar rato terug (' + verwacht + ') plus de €0,01');
ok(M.terug.at(-1).omschrijving.includes('herroeping'), 'omschrijving bij Mollie');
// een incasso die nog onderweg was: komt binnen na het herroepen → helemaal terug, toegang blijft dicht
M.betalingen.tr_laat12345 = { id: 'tr_laat12345', status: 'paid', subscriptionId: 'sub_' + B.t, customerId: 'cst_' + B.t, amount: { currency: 'EUR', value: '5.95' }, paidAt: NU.toISOString() };
await hook('tr_laat12345');
gelijk([await terugOp('tr_laat12345'), (await ab(B.id)).status], ['5.95', 'beeindigd'], 'incasso na herroepen: helemaal terug, blijft beeindigd');
await hook('tr_laat12345');
gelijk(M.terug.filter(t => t.betaling === 'tr_laat12345').length, 1, 'webhook twee keer: maar één keer terugbetaald');

// ---------- 3. na 14 dagen: geen herroepen meer ----------
const C = await nieuweOuder({ aangemeld: new Date(+NU - 15 * DAG), tot: new Date(+NU + 20 * DAG), betalingen: [{ bedrag: '5.95', op: new Date(+NU - 8 * DAG) }] });
ok(!(await ouder(C.t, { actie: 'status' })).herroepenTot, 'dag 15: knop weg');
ok(!(await ouder(C.t, { actie: 'status' })).herroepen, 'niet herroepen: geen ontvangstbewijs');
r = await ouder(C.t, { actie: 'herroepen', bevestig: true });
gelijk([r.http, (await ab(C.id)).status], [409, 'actief'], 'dag 15: herroepen geweigerd, abonnement loopt door');

// ---------- 4. jaar: opzeggen in het eerste jaar = niets terug ----------
const D = await nieuweOuder({ plan: 'jaar', aangemeld: new Date(+NU - 100 * DAG), tot: new Date(+NU + 258 * DAG), betalingen: [{ bedrag: '35.00', op: new Date(+NU - 93 * DAG) }] });
let voor = M.terug.length;
r = await ouder(D.t, { actie: 'opzeggen' });
gelijk([r.terugbetaald, M.terug.length - voor, (await ab(D.id)).status], [null, 0, 'opgezegd'], 'eerste jaar opzeggen: niets terug');
ok(+new Date((await ab(D.id)).betaald_tot) === +NU + 258 * DAG, 'eerste jaar: toegang tot einde jaar');

// ---------- 5. jaar: opzeggen na automatische verlenging = 1 maand opzegtermijn, rest terug ----------
const verlengd = new Date('2027-01-01T08:00:00Z'); NU = new Date('2027-03-10T12:00:00Z');
const E = await nieuweOuder({ plan: 'jaar', aangemeld: new Date('2025-12-20T08:00:00Z'), tot: new Date('2028-01-01T08:00:00Z'), betalingen: [{ bedrag: '35.00', op: new Date('2025-12-27T08:00:00Z') }, { bedrag: '35.00', op: verlengd }] });
r = await ouder(E.t, { actie: 'opzeggen' });
const eind = new Date('2028-01-01T08:00:00Z'), nieuwEind = new Date('2027-04-10T12:00:00Z');
const v2 = (Math.floor(3500 * (+eind - +nieuwEind) / (+eind - +verlengd)) / 100).toFixed(2);
gelijk([r.terugbetaald, (await ab(E.id)).status], [v2, 'opgezegd'], 'na verlenging: rest van het jaar terug (' + v2 + ')');
gelijk(new Date((await ab(E.id)).betaald_tot).toISOString(), nieuwEind.toISOString(), 'toegang nog één maand');
gelijk(await terugOp('tr_' + E.t + 'x1'), v2, 'terugbetaling vastgelegd bij de verlenging');

console.log(`Terugbetalen: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
