// Test van abonnement wijzigen: apps erbij of eraf en overstappen tussen per maand en per jaar.
// Echte database (PGlite) met de echte migraties en de echte serverlogica; Mollie nagebootst.
import { maakDb } from './testdb.mjs';
import { ouderHandler, webhookHandler } from '../supabase/functions/_shared/handlers.js';
import { pakketUitApps, datumNL } from '../supabase/functions/_shared/regels.js';
const plusMaand = d => { const x = new Date(d); x.setUTCMonth(x.getUTCMonth() + 1); return x; };

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);
const { q, db } = await maakDb();
const DAG = 864e5;
let NU = new Date('2027-01-10T12:00:00Z');
const M = { abonnementen: {}, betalingen: {}, n: 0, terug: [] };
const mollie = {
  testmodus: true,
  async wijzigAbonnement(k, id, w) { M.abonnementen[id] = Object.assign(M.abonnementen[id] || {}, w); return M.abonnementen[id]; },
  async maakBetaling(b) { const id = 'tr_bij' + String(++M.n).padStart(6, '0'); M.betalingen[id] = Object.assign({ id, status: 'open' }, b); return M.betalingen[id]; },
  async betaling(id) { return JSON.parse(JSON.stringify(M.betalingen[id])); },
  async stopAbonnement() { return null; },
  async terugbetalen(betaling, bedrag, omschrijving, sleutel) { M.terug.push({ betaling, bedrag }); return {}; },
};
const tokens = {};
const deps = { db, mollie, nu: () => NU, async wie(t) { return tokens[t] || null; },
  cfg: { site: 'https://op-niveau.nl', webhookUrl: 'https://x/functions/v1/mollie-webhook', origins: ['https://op-niveau.nl'], emailSleutel: 'test-sleutel-1234567890' } };
const F = ouderHandler(deps), H = webhookHandler(deps);
const ouder = async (t, body) => { const r = await F(new Request('https://x/functions/v1/ouder', { method: 'POST', headers: { authorization: 'Bearer ' + t, origin: 'https://op-niveau.nl', 'content-type': 'application/json' }, body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
const hook = id => H(new Request('https://x/functions/v1/mollie-webhook', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'id=' + id }));
const ab = async id => (await q('select * from public.abonnementen where ouder_id = $1', [id]))[0];
const sub = t => M.abonnementen['sub_' + t];

let n = 0;
async function nieuweOuder({ pakket = 'combi', extra = '', plan = 'maand', status = 'actief', tot, bedrag = '5.95' }) {
  const t = 't' + (++n), id = (await q('insert into auth.users(email) values ($1) returning id', [t + '@voorbeeld.nl']))[0].id;
  tokens[t] = { id, email: t + '@voorbeeld.nl' };
  await q('insert into public.ouders(id, mollie_klant) values ($1,$2) on conflict (id) do update set mollie_klant = $2', [id, 'cst_' + t]);
  await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Kim', 'groep 5')", [id]);
  await q("insert into public.abonnementen(ouder_id, pakket, extra, plan, status, betaald_tot, proef_eind, mollie_abonnement, bedrag, mandaat) values ($1,$2,string_to_array($3, ',')::text[],$4,$5,$6,$7,$8,$9,'mdt_1')",
    [id, pakket, extra, plan, status, tot.toISOString(), status === 'proef' ? tot.toISOString() : null, 'sub_' + t, bedrag]);
  M.abonnementen['sub_' + t] = { amount: { currency: 'EUR', value: bedrag }, interval: plan === 'jaar' ? '12 months' : '1 month' };
  return { t, id };
}
const termijn = async (o, id, bedrag) => {
  M.betalingen[id] = { id, status: 'paid', subscriptionId: 'sub_' + o.t, customerId: 'cst_' + o.t, amount: { currency: 'EUR', value: bedrag }, paidAt: NU.toISOString() };
  await hook(id);
};

// ---------- regels: apps → pakket ----------
gelijk(pakketUitApps(['taal', 'rekenen', 'topo']), { pakket: 'compleet', extra: [] }, 'Rekenen + Taal + Topo = Compleet (Sander 9-12)');
gelijk(pakketUitApps(['topo', 'taal']), { pakket: 'taal', extra: ['topo'] }, 'Taal + Topo = Taal met Topo (staffel)');
gelijk(pakketUitApps(['topo']), { pakket: 'topo', extra: [] }, 'alleen Topo = pakket Topo');
gelijk([pakketUitApps([]), pakketUitApps(['schaak']), pakketUitApps('rekenen')], [null, null, null], 'leeg of onbekend: geweigerd');

// ---------- 1. proefweek: van maand naar jaar en apps wijzigen gaan direct in ----------
const A = await nieuweOuder({ status: 'proef', extra: 'topo', bedrag: '7.45', tot: new Date(+NU + 6 * DAG) });
let r = await ouder(A.t, { actie: 'termijn', plan: 'jaar' });
gelijk([r.http, r.prijs, (await ab(A.id)).plan, (await ab(A.id)).wijziging], [200, '44.00', 'jaar', null], 'proef: direct per jaar, €44');
gelijk([sub(A.t).amount.value, sub(A.t).interval, sub(A.t).startDate], ['44.00', '12 months', datumNL(new Date(+NU + 6 * DAG))], 'Mollie: €44 elke 12 maanden, eerste afschrijving na de proefweek');
r = await ouder(A.t, { actie: 'apps', apps: ['taal'] });
gelijk([r.http, r.prijs, (await ab(A.id)).pakket, (await ab(A.id)).extra, (await ab(A.id)).wijziging], [200, '29.00', 'taal', [], null], 'proef: alleen Taal, direct, €29 per jaar');
r = await ouder(A.t, { actie: 'apps', apps: [] }); gelijk(r.http, 400, 'geen enkele app: geweigerd');
r = await ouder(A.t, { actie: 'termijn', plan: 'week' }); gelijk(r.http, 400, 'onbekende termijn geweigerd');

// ---------- 2. per maand, betaald: overstappen naar jaar gaat in bij de volgende afschrijving ----------
const B = await nieuweOuder({ extra: 'topo', bedrag: '7.45', tot: new Date(+NU + 20 * DAG) });
r = await ouder(B.t, { actie: 'termijn', plan: 'jaar' });
const bAb = await ab(B.id);
gelijk([r.http, bAb.plan, bAb.wijziging && bAb.wijziging.plan, bAb.bedrag], [200, 'maand', 'jaar', '44.00'], 'maand → jaar: deze maand loopt gewoon af, daarna per jaar');
gelijk([sub(B.t).amount.value, sub(B.t).interval, sub(B.t).startDate], ['44.00', '12 months', datumNL(new Date(+NU + 20 * DAG))], 'Mollie: volgende afschrijving €44 op dezelfde dag, daarna jaarlijks');
let st = await ouder(B.t, { actie: 'status' });
gelijk([st.abonnement.plan, st.abonnement.wijziging], ['maand', { pakket: 'combi', extra: ['topo'], plan: 'jaar' }], 'status toont de overstap');
r = await ouder(B.t, { actie: 'termijn', plan: 'maand' });
gelijk([(await ab(B.id)).wijziging, sub(B.t).amount.value, sub(B.t).interval], [null, '7.45', '1 month'], 'toch terug naar maand: overstap vervalt');
await ouder(B.t, { actie: 'termijn', plan: 'jaar' });
NU = new Date(+NU + 20 * DAG);
r = await ouder(B.t, { actie: 'apps', apps: ['rekenen'] }); gelijk(r.http, 409, 'afschrijving onderweg: even niet wijzigen');
ok(/niets gewijzigd/.test(r.fout) && /rond \d+ \w+/.test(r.fout), 'melding zegt dat er niets gewijzigd is en vanaf wanneer het weer kan: ' + r.fout);
await termijn(B, 'tr_jaar000001', '44.00');
const bNa = await ab(B.id);
gelijk([bNa.plan, bNa.wijziging, bNa.status], ['jaar', null, 'actief'], 'jaarbedrag binnen: nu per jaar');
ok(Math.abs(+new Date(bNa.betaald_tot) - +new Date('2028-01-30T12:00:00Z')) < 2 * DAG, 'betaald tot een jaar later (' + bNa.betaald_tot + ')');
NU = new Date('2027-01-10T12:00:00Z');

// ---------- 3. per maand: app erbij direct, app eraf aan het einde van de maand ----------
const C = await nieuweOuder({ pakket: 'taal', bedrag: '3.95', tot: new Date(+NU + 15 * DAG) });
r = await ouder(C.t, { actie: 'apps', apps: ['taal', 'rekenen'] });
gelijk([r.prijs, (await ab(C.id)).pakket, (await ab(C.id)).wijziging, sub(C.t).amount.value, Object.keys(M.betalingen).filter(x => x.startsWith('tr_bij')).length], ['5.95', 'combi', null, '5.95', 0], 'maand: Rekenen erbij, direct, €5,95 vanaf de volgende maand, niets bijbetalen');
r = await ouder(C.t, { actie: 'apps', apps: ['taal'] });
const cAb = await ab(C.id);
gelijk([r.prijs, cAb.pakket, cAb.wijziging.pakket, cAb.wijziging.extra, cAb.wijziging.plan, sub(C.t).amount.value], ['3.95', 'combi', 'taal', [], 'maand', '3.95'], 'maand: Rekenen eraf, blijft tot de volgende afschrijving, daarna €3,95');
r = await ouder(C.t, { actie: 'extra', module: 'topo', aan: true });
gelijk([(await ab(C.id)).extra, (await ab(C.id)).wijziging.extra, sub(C.t).amount.value], [[], ['topo'], '5.95'], 'oude Topo-knop werkt mee: deze maand Compleet, volgende maand Taal + Topo €5,95');
NU = new Date(+NU + 15 * DAG);
await termijn(C, 'tr_maand00001', '5.95');
gelijk([(await ab(C.id)).pakket, (await ab(C.id)).extra, (await ab(C.id)).wijziging], ['taal', ['topo'], null], 'na de afschrijving: alleen nog Taal + Topo');
NU = new Date('2027-01-10T12:00:00Z');

// ---------- 4. per jaar: app erbij = rest van het jaar bijbetalen; mislukt die, dan gaat de app weer uit ----------
const D = await nieuweOuder({ pakket: 'taal', plan: 'jaar', bedrag: '29.00', tot: new Date(+NU + 182 * DAG) });
r = await ouder(D.t, { actie: 'apps', apps: ['taal', 'rekenen'] });
const bij = Object.values(M.betalingen).filter(b => b.metadata && b.metadata.soort === 'bijbetaling').at(-1);
const deel = 182 * DAG / (+new Date(+NU + 182 * DAG) - +new Date(new Date(+NU + 182 * DAG).setUTCFullYear(new Date(+NU + 182 * DAG).getUTCFullYear() - 1)));
gelijk([r.bijbetaling, bij.amount.value, bij.sequenceType, bij.mandateId], [(Math.round(1000 * deel) / 100).toFixed(2), (Math.round(1000 * deel) / 100).toFixed(2), 'recurring', 'mdt_1'], 'jaar: Rekenen erbij, rest van het jaar (€10 naar rato) via de incasso');
gelijk([(await ab(D.id)).pakket, sub(D.t).amount.value], ['combi', '39.00'], 'jaar: direct Rekenen + Taal, volgend jaar €39');
M.betalingen[bij.id].status = 'failed'; M.betalingen[bij.id].customerId = 'cst_' + D.t; await hook(bij.id);
gelijk([(await ab(D.id)).pakket, sub(D.t).amount.value], ['taal', '29.00'], 'bijbetaling mislukt: terug naar alleen Taal, €29');
r = await ouder(D.t, { actie: 'apps', apps: ['taal', 'topo'] });
const bij2 = Object.values(M.betalingen).at(-1);
M.betalingen[bij2.id].status = 'paid'; M.betalingen[bij2.id].customerId = 'cst_' + D.t; M.betalingen[bij2.id].paidAt = NU.toISOString(); await hook(bij2.id);
gelijk([(await ab(D.id)).pakket, (await ab(D.id)).extra, sub(D.t).amount.value], ['taal', ['topo'], '39.00'], 'bijbetaling gelukt: Taal + Topo blijft, volgend jaar €39');
// jaar: app eraf = blijft tot het einde van het jaar, geen terugbetaling
const terugVoor = M.terug.length;
r = await ouder(D.t, { actie: 'apps', apps: ['taal'] });
gelijk([(await ab(D.id)).extra, (await ab(D.id)).wijziging.extra, sub(D.t).amount.value, M.terug.length - terugVoor], [['topo'], [], '29.00', 0], 'jaar: Topo eraf, blijft tot het einde van het jaar, daarna €29, niets terug');
// herroepen binnen de bedenktijd betaalt ook de bijbetaling naar rato terug
await q("insert into public.betalingen(mollie_id, ouder_id, soort, plan, bedrag, status, aangemaakt, betaald_op, verwerkt) values ('tr_eerste' || $2, $1, 'eerste', 'jaar', '29.00', 'paid', $3, $3, true)", [D.id, D.t, new Date(+NU - 2 * DAG).toISOString()]);
r = await ouder(D.t, { actie: 'herroepen', bevestig: true });
ok(M.terug.some(t => t.betaling === bij2.id), 'herroepen: bijbetaling ook terug');

// ---------- 5. achterstand of opgezegd: niet wijzigen ----------
const E = await nieuweOuder({ status: 'achterstand', tot: new Date(+NU + 5 * DAG) });
r = await ouder(E.t, { actie: 'termijn', plan: 'jaar' }); gelijk(r.http, 409, 'achterstand: eerst betalen');
const G = await nieuweOuder({ tot: new Date(+NU + 10 * DAG) });
await ouder(G.t, { actie: 'termijn', plan: 'jaar' });
await ouder(G.t, { actie: 'opzeggen' });
gelijk([(await ab(G.id)).status, (await ab(G.id)).wijziging], ['opgezegd', null], 'opzeggen: overstap vervalt');

// ---------- afschrijving onderweg (Sander 15-12): een vak erbij of Compleet kan wel, eraf niet ----------
{
  const ALLE = ['rekenen', 'taal', 'topo', 'engels', 'lezen', 'typen', 'geschiedenis', 'natuur', 'verkeer', 'burgerschap', 'woordjes'];
  const O = await nieuweOuder({ pakket: 'taal', plan: 'maand', bedrag: '3.95', tot: new Date(+NU) });   // geen proefweek: eerste incasso onderweg
  let r = await ouder(O.t, { actie: 'termijn', plan: 'jaar' }); gelijk(r.http, 409, 'onderweg: maand/jaar wisselen nog niet');
  ok(/Compleet kan wel meteen/.test(r.fout), 'melding zegt dat erbij of Compleet wel kan: ' + r.fout);
  r = await ouder(O.t, { actie: 'apps', apps: ALLE });
  const o1 = await ab(O.id);
  gelijk([r.http, o1.pakket, o1.wijziging, sub(O.t).amount.value], [200, 'compleet', null, '7.95'], 'onderweg: Taal → Compleet gaat meteen in, volgende termijnen €7,95');
  r = await ouder(O.t, { actie: 'apps', apps: ['taal'] }); gelijk(r.http, 409, 'onderweg: terug naar één vak nog niet');
  ok(/vak eraf pas als/.test(r.fout), 'melding: eraf pas na de afschrijving: ' + r.fout);
  await termijn(O, 'tr_onderweg01', '3.95');   // de incasso die al onderweg was, nog met het oude bedrag
  const o2 = await ab(O.id);
  gelijk([o2.status, o2.pakket], ['actief', 'compleet'], 'oude incasso (€3,95) komt binnen: geaccepteerd, Compleet blijft');
  ok(Math.abs(+new Date(o2.betaald_tot) - +plusMaand(NU)) < 2 * DAG, 'betaald tot een maand later (' + o2.betaald_tot + ')');

  const J = await nieuweOuder({ pakket: 'taal', plan: 'jaar', bedrag: '29.00', tot: new Date(+NU + DAG) });
  r = await ouder(J.t, { actie: 'apps', apps: ALLE });
  const bij = Object.values(M.betalingen).filter(b => b.metadata && b.metadata.ouder === J.id && b.metadata.soort === 'bijbetaling');
  gelijk([r.http, (await ab(J.id)).pakket, r.bijbetaling, bij.length && bij[0].amount.value], [200, 'compleet', '20.00', '20.00'], 'onderweg per jaar: Compleet meteen, verschil voor het hele nieuwe jaar (€49 - €29) bijbetaald');
}

console.log(`\nWijzigen: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
