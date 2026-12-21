// Test van het Pabo op Niveau-licentie (Sander 11-12): €49 (vanaf 16-12), 12 maanden, max 2 apparaten, zonder account.
// Echte database (PGlite) met de echte migraties en de echte serverlogica; Mollie nagebootst.
import { maakDb } from './testdb.mjs';
import { ouderHandler, webhookHandler } from '../supabase/functions/_shared/handlers.js';
import { VOORWAARDEN_VERSIE, PABO, isPabocode, normaliseerPabocode } from '../supabase/functions/_shared/regels.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);
const { q, db } = await maakDb();
let NU = new Date('2026-12-15T12:00:00Z');
const M = { betalingen: {}, n: 0, terug: [], gestopt: [] };
const mollie = {
  testmodus: true,
  async maakBetaling(b) { const id = 'tr_pab' + String(++M.n).padStart(6, '0'); M.betalingen[id] = Object.assign({ id, status: 'open' }, b); return Object.assign({ _links: { checkout: { href: 'https://www.mollie.com/checkout/' + id } } }, M.betalingen[id]); },
  async betaling(id) { if (!M.betalingen[id]) { const e = new Error('404'); e.status = 404; throw e; } return JSON.parse(JSON.stringify(M.betalingen[id])); },
  async terugbetalen(id, bedrag) { M.terug.push([id, bedrag]); return {}; },
  async stopAbonnement(klant, id) { M.gestopt.push(id); return null; },
  async wijzigAbonnement() { return {}; },
};
const tokens = {};   // geen accounts nodig
const deps = { db, mollie, nu: () => NU, async wie(t) { return tokens[t] || null; },
  cfg: { site: 'https://op-niveau.nl', webhookUrl: 'https://x/functions/v1/mollie-webhook', origins: ['https://op-niveau.nl'], emailSleutel: 'test-sleutel-1234567890' } };
const F = ouderHandler(deps), H = webhookHandler(deps);
let ipTeller = 1;
const ouder = async (t, body, ipAdres = '10.0.0.' + ipTeller) => { const r = await F(new Request('https://x/functions/v1/ouder', { method: 'POST', headers: Object.assign({ origin: 'https://op-niveau.nl', 'content-type': 'application/json', 'x-forwarded-for': ipAdres }, t ? { authorization: 'Bearer ' + t } : {}), body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
const hook = id => H(new Request('https://x/functions/v1/mollie-webhook', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'id=' + id }));
async function koopEnBetaal() {
  const r = await ouder(null, { actie: 'pabo_kopen', akkoord: PABO.voorwaarden, afstand: true });
  const p = Object.values(M.betalingen).at(-1);
  Object.assign(M.betalingen[p.id], { status: 'paid', paidAt: NU.toISOString(), amountRefunded: { value: '0.00', currency: 'EUR' } });
  await hook(p.id);
  return Object.assign(await ouder(null, { actie: 'pabo_ophalen', geheim: r.geheim }), { geheim: r.geheim, mollie: p.id });
}
const controle = (code, apparaat, ipAdres) => ouder(null, { actie: 'pabo_controleren', code, apparaat }, ipAdres);
const APP = n => 'apparaat-' + String(n).padStart(12, '0');

// ---------- info en kopen zonder account ----------
let r = await ouder(null, { actie: 'pabo_info' });
gelijk([r.bedrag, r.maanden, r.apparaten, r.voorwaarden], ['49.00', 12, 2, '2026-12-16-pabo'], 'pabo_info: €49, 12 maanden, 2 apparaten, eigen voorwaardenversie');
r = await ouder(null, { actie: 'pabo_kopen', afstand: true }); gelijk(r.http, 400, 'zonder akkoord voorwaarden: geweigerd');
r = await ouder(null, { actie: 'pabo_kopen', akkoord: true, afstand: true }); gelijk(r.http, 400, 'akkoord: true is niet genoeg (versie nodig)');
r = await ouder(null, { actie: 'pabo_kopen', akkoord: PABO.voorwaarden }); gelijk(r.http, 400, 'zonder afzien van bedenktijd: geweigerd');
r = await ouder(null, { actie: 'pabo_kopen', akkoord: PABO.voorwaarden, afstand: true, bedrag: '0.01' });
ok(r.betaalUrl && /^gz_/.test(r.geheim), 'kopen: betaallink en geheim');
const p1 = Object.values(M.betalingen).at(-1), g1 = r.geheim;
gelijk([p1.amount.value, p1.method, p1.sequenceType, p1.metadata.soort, p1.redirectUrl, p1.customerId], ['49.00', 'ideal', 'oneoff', 'pabo', 'https://op-niveau.nl/pabo/?betaling=terug', undefined], 'eenmalige iDEAL-betaling van €49 (bedrag uit verzoek genegeerd), terug naar /pabo/');
let o = await ouder(null, { actie: 'pabo_ophalen', geheim: g1 });
gelijk([o.status, o.code], ['open', undefined], 'nog niet betaald: geen code');
gelijk((await ouder(null, { actie: 'pabo_ophalen', geheim: 'gz_' + 'x'.repeat(43) })).http, 404, 'onbekend geheim: 404');
ok(!JSON.stringify(await q('select * from prive.pabo_licenties')).includes(g1), 'het geheim staat niet in de database');

// ---------- betalen: code ----------
Object.assign(M.betalingen[p1.id], { status: 'paid', paidAt: NU.toISOString() });
o = await ouder(null, { actie: 'pabo_ophalen', geheim: g1 });   // zonder webhook: ophalen kijkt zelf bij Mollie
ok(o.status === 'betaald' && isPabocode(o.code) && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(o.code), 'betaald: licentiecode XXXX-XXXX');
gelijk(o.tot && o.tot.slice(0, 10), '2027-12-15', 'geldig tot 15-12-2027 (12 maanden)');
const code1 = o.code;
await hook(p1.id); await hook(p1.id);
gelijk((await q("select count(*)::int n from public.logboek where soort = 'pabo_betaald'"))[0].n, 1, 'webhook vaker: één keer verwerkt');
ok(!JSON.stringify(await q('select * from prive.pabo_licenties')).includes(normaliseerPabocode(code1)), 'de code staat niet leesbaar in de database');
gelijk((await ouder(null, { actie: 'pabo_ophalen', geheim: g1 })).code, code1, 'de koper kan de code later opnieuw ophalen');

// ---------- controleren op apparaten ----------
r = await controle(code1, APP(1)); gelijk([r.geldig, r.tot && r.tot.slice(0, 10)], [true, '2027-12-15'], 'eerste apparaat: geldig tot 15-12-2027');
r = await controle(code1.toLowerCase().replace('-', ' '), APP(1)); gelijk(r.geldig, true, 'zelfde apparaat, kleine letters en spatie: geldig');
r = await controle(code1, APP(2)); gelijk(r.geldig, true, 'tweede apparaat: geldig');
r = await controle(code1, APP(3)); gelijk([r.geldig, r.reden], [false, 'apparaten'], 'derde apparaat: geweigerd (max 2)');
r = await controle(code1, APP(2)); gelijk(r.geldig, true, 'tweede apparaat blijft werken');
ok(!JSON.stringify(await q('select apparaten from prive.pabo_licenties')).includes(APP(1)), 'apparaat-id staat niet leesbaar in de database');
r = await controle('AAAA-BBBB', APP(1), '10.0.9.1'); gelijk([r.geldig, r.reden], [false, 'onbekend'], 'verkeerde code: onbekend');
r = await controle(code1, 'kort'); gelijk(r.http, 400, 'ongeldig apparaat-id: 400');
// open (niet betaalde) licentie geeft geen toegang
const r2 = await ouder(null, { actie: 'pabo_kopen', akkoord: PABO.voorwaarden, afstand: true });
ok(!(await ouder(null, { actie: 'pabo_ophalen', geheim: r2.geheim })).code, 'open aankoop: geen code');
// raden wordt afgeremd
let geremd = false;
for (let i = 0; i < 25 && !geremd; i++) { const x = await controle('ZZZZ-' + 'ABCDEFGHJKMNPQRSTUVWXYZ'.slice(i % 20, i % 20 + 4), APP(5), '10.0.8.8'); if (x.http === 429) geremd = true; }
ok(geremd, 'veel foute codes vanaf één adres: afgeremd (429)');

// ---------- verlopen en terugboeken ----------
NU = new Date('2027-12-16T12:00:00Z');
r = await controle(code1, APP(1), '10.0.7.1'); gelijk([r.geldig, r.reden], [false, 'verlopen'], 'na 12 maanden: verlopen');
NU = new Date('2026-12-16T12:00:00Z');
const k2 = await koopEnBetaal();
ok((await controle(k2.code, APP(1), '10.0.7.2')).geldig, 'tweede licentie: geldig');
Object.assign(M.betalingen[k2.mollie], { amountChargedBack: { value: '49.00', currency: 'EUR' } }); await hook(k2.mollie);
r = await controle(k2.code, APP(1), '10.0.7.3'); gelijk([r.geldig, r.reden], [false, 'ingetrokken'], 'teruggeboekt: licentie ingetrokken');
// mislukte betaling
const r3 = await ouder(null, { actie: 'pabo_kopen', akkoord: PABO.voorwaarden, afstand: true });
const p3 = Object.values(M.betalingen).at(-1); M.betalingen[p3.id].status = 'canceled'; await hook(p3.id);
gelijk((await ouder(null, { actie: 'pabo_ophalen', geheim: r3.geheim })).status, 'mislukt', 'geannuleerde betaling: mislukt, geen code');
// geen persoonsgegevens: alleen deze kolommen
gelijk((await q("select column_name from information_schema.columns where table_schema = 'prive' and table_name = 'pabo_licenties' order by ordinal_position")).map(x => x.column_name),
  ['id', 'koper_hash', 'code_hash', 'mollie_id', 'bedrag', 'status', 'aangemaakt', 'betaald_op', 'loopt_tot', 'apparaten', 'actie'], 'tabel heeft geen naam, e-mail of andere persoonsgegevens');

// ---------- actiecodes studieverenigingen (Sander 21-12): ledenprijs €39, €5 per toegang naar de kas ----------
r = await ouder(null, { actie: 'pabo_info', actie_code: ' pablo ' }, '10.0.6.1');
gelijk([r.bedrag, r.actie && r.actie.code, r.actie && r.actie.bedrag], ['49.00', 'PABLO', '39.00'], 'pabo_info met actiecode: gewone prijs €49 en ledenprijs €39 (spaties en kleine letters mogen)');
r = await ouder(null, { actie: 'pabo_info', actie_code: 'BESTAATNIET' }, '10.0.6.1');
gelijk(r.actie, null, 'onbekende actiecode: geen ledenprijs');
r = await ouder(null, { actie: 'pabo_info', actie_code: 'talland' }, '10.0.6.1');
gelijk([r.actie && r.actie.code, r.actie && r.actie.bedrag], ['TALLAND', '39.00'], 'pabo_info met de code van een roc: €39');
r = await ouder(null, { actie: 'pabo_kopen', akkoord: PABO.voorwaarden, afstand: true, actie_code: 'BESTAATNIET' }, '10.0.6.2');
gelijk(r.http, 400, 'kopen met onbekende actiecode: geweigerd, geen betaling van €49 zonder dat de student het weet');
const voorActie = Object.keys(M.betalingen).length;
r = await ouder(null, { actie: 'pabo_kopen', akkoord: PABO.voorwaarden, afstand: true, actie_code: 'pablo', bedrag: '1.00' }, '10.0.6.3');
const pa = Object.values(M.betalingen).at(-1);
ok(Object.keys(M.betalingen).length === voorActie + 1, 'kopen met actiecode: één betaling');
gelijk([pa.amount.value, /ledenprijs S\.V\. Pablo/.test(pa.description)], ['39.00', true], 'betaling van €39 met de vereniging in de omschrijving (bedrag uit verzoek genegeerd)');
Object.assign(M.betalingen[pa.id], { status: 'paid', paidAt: NU.toISOString() }); await hook(pa.id);
o = await ouder(null, { actie: 'pabo_ophalen', geheim: r.geheim }, '10.0.6.3');
gelijk([o.status, o.bedrag, isPabocode(o.code)], ['betaald', '39.00', true], 'ledenprijs betaald: gewone licentiecode');
ok((await controle(o.code, APP(1), '10.0.6.4')).geldig, 'licentie met ledenprijs werkt zoals een gewone');
// verlopen of uitgezette code werkt niet meer
await q("update prive.pabo_acties set actief = false where code = 'EMILE'");
gelijk((await ouder(null, { actie: 'pabo_info', actie_code: 'EMILE' }, '10.0.6.5')).actie, null, 'uitgezette actiecode: geen ledenprijs');
NU = new Date('2027-09-01T12:00:00Z');
gelijk((await ouder(null, { actie: 'pabo_info', actie_code: 'PABLO' }, '10.0.6.6')).actie, null, 'na 31-8-2027: actiecode verlopen');
NU = new Date('2026-12-16T12:00:00Z');
// beheer: telling per code en kasbijdrage per kwartaal
const S = (await q("insert into auth.users(email) values ('beheer@voorbeeld.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [S]);
tokens.b1 = { id: S, aal: 'aal1' }; tokens.b2 = { id: S, aal: 'aal2' };
ok(!(await ouder('b1', { actie: 'beheer_pabo_acties' })).acties, 'zonder tweestapsverificatie geen overzicht');
r = await ouder('b2', { actie: 'beheer_pabo_acties' });
const pablo = (r.acties || []).find(a => a.code === 'PABLO');
gelijk([r.acties && r.acties.length, pablo && pablo.verkocht, pablo && pablo.kasTotaal, pablo && JSON.stringify(pablo.kwartalen)], [57, 1, '5.00', JSON.stringify([{ kwartaal: '2026-K4', verkocht: 1, kas: '5.00' }])], 'beheer: 11 verenigingen + 46 opleidingen, PABLO 1 verkocht = €5 voor de kas in 2026-K4');
const talland = r.acties.find(a => a.code === 'TALLAND');
gelijk([talland && talland.bedrag, talland && talland.kas, talland && talland.kasTotaal], ['39.00', '0.00', '0.00'], 'opleidingscode (Sander 21-12): €39, geen kasbijdrage');
// teruggeboekt telt niet mee voor de kas
Object.assign(M.betalingen[pa.id], { amountChargedBack: { value: '39.00', currency: 'EUR' } }); await hook(pa.id);
r = await ouder('b2', { actie: 'beheer_pabo_acties' });
gelijk(r.acties.find(a => a.code === 'PABLO').verkocht, 0, 'teruggeboekte aankoop telt niet mee voor de kas');
r = await ouder('b2', { actie: 'beheer_pabo_actie', code: 'test1', vereniging: 'Testvereniging', bedrag: '39', kas: '5', tot: '2027-06-30T21:59:59Z' });
ok(r.acties && r.acties.some(a => a.code === 'TEST1' && a.bedrag === '39.00'), 'beheer: nieuwe actiecode toevoegen');
gelijk((await ouder('b2', { actie: 'beheer_pabo_actie', code: 'TEST2', vereniging: 'X Y', bedrag: '60', kas: '5', tot: '2027-06-30' })).http, 400, 'ledenprijs boven de gewone prijs: geweigerd');
gelijk((await ouder('b2', { actie: 'beheer_pabo_actie', code: 'TEST3', vereniging: 'X Y', bedrag: '39', kas: '40', tot: '2027-06-30' })).http, 400, 'kasbijdrage hoger dan de ledenprijs: geweigerd');
r = await ouder('b2', { actie: 'beheer_pabo_actie', code: 'TEST1', actief: false });
gelijk(r.acties.find(a => a.code === 'TEST1').actief, false, 'beheer: actiecode uitzetten');
gelijk((await q("select column_name from information_schema.columns where table_schema = 'prive' and table_name = 'pabo_acties' order by ordinal_position")).map(x => x.column_name),
  ['code', 'vereniging', 'bedrag', 'kas', 'tot', 'actief', 'aangemaakt'], 'actiecodes: alleen code, vereniging, bedragen en data, geen gegevens van leden');
gelijk(PABO.bedrag, '49.00', 'prijs €49 (Sander 16-12)');

console.log(`\nPabo-licentie: ${goed} goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
