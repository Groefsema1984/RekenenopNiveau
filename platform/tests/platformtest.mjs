// Test van de ouderomgeving: echte Postgres (PGlite) met de echte migratie, de echte serverlogica en een nagebootste Mollie.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/platformtest.mjs
import { maakDb } from './testdb.mjs';
import { mollieClient } from '../supabase/functions/_shared/mollie.js';
import { ouderHandler, appHandler, webhookHandler, woordjesHandler, LEES_PER_DAG, stemHandler, STEM_TEKENS_PER_DAG } from '../supabase/functions/_shared/handlers.js';
import { PAKKETTEN, sha256, hmac, toegang, plusMaanden, nieuweKoppelcode, normaliseerKoppelcode, datumNL, VOORWAARDEN_VERSIE, tarief, pakketUitApps, schoonExtra, mogelijkeBedragen, accountInlog, normaliseerAccountcode, mergeStaat, schoonStaat, schoonEvent, slimEvent, gegevenSchoon, APPS } from '../supabase/functions/_shared/regels.js';
// Gevallen voor de witte lijst van 'gegeven' (keuring 16 GV en GV2, 24-12): [invoer, verwachte uitkomst].
const P = t => '[eigen antwoord, ' + [...t].length + ' tekens]';
const GEGEVEN_GEVALLEN = [
  ['12,5', '12,5'], ['hont', 'hont', 'hond'], ['56 cm³', '56 cm³'], ['56cm³', '56cm³'], ['12 meter', '12 meter'], ['€ 5,50', '€ 5,50'], ['3 x 4 = 12', '3 x 4 = 12'],
  ['B', 'B'], ['b', 'B'], ['A-2, B-1', 'A-2, B-1'], ['1 → 3 → 2', '1 → 3 → 2'], ['ja', 'ja'], ['niet waar', 'niet waar'], ['fout', 'fout'],
  ['Eigen aanpak: bijna', 'Eigen aanpak: bijna'], ['Eigen aanpak: bijna · ik heet Lisa', 'Eigen aanpak: bijna'], ['(niet gemaakt)', '(niet gemaakt)'],
  ['zin 2', 'zin 2'], ['zin 3: 12', 'zin 3: 12'], ['zin 3: hont', 'zin 3: hont', 'hond'], ['[eigen antwoord, 32 tekens]', '[eigen antwoord, 32 tekens]'],
  ['zin 3: [eigen antwoord, 13 tekens]', 'zin 3: [eigen antwoord, 13 tekens]'], ['[weggelaten]', '[weggelaten]'],
  ['De Rijn', P('De Rijn')], ['Lisa de Vries', P('Lisa de Vries')], ['ik heet Lisa', P('ik heet Lisa')], ['ik word gepest', P('ik word gepest')],
  ['mijn moeder slaat me', P('mijn moeder slaat me')], ['14000 ik heet Lisa', P('14000 ik heet Lisa')], ['14 Lisa', P('14 Lisa')], ['56 Lisa de Vries m³', P('56 Lisa de Vries m³')],
  ['zin 3: Lisa de Vries', 'zin 3: ' + P('Lisa de Vries')], ['zin 3: Lisa wordt morgen tien jaar.', 'zin 3: ' + P('Lisa wordt morgen tien jaar.')],
  ['zin 2: Lisa loopt naar huis.', 'zin 2: ' + P('Lisa loopt naar huis.')], ['zin 2: Zoë wordt boos.', 'zin 2: ' + P('Zoë wordt boos.')],
  ['zin 3: Haar opa heeft Sem voor haar gekocht', 'zin 3: ' + P('Haar opa heeft Sem voor haar gekocht')], ['zin 2: Ze word boos.', 'zin 2: ' + P('Ze word boos.')],
  ['lisa at gmail dot com', P('lisa at gmail dot com')], ['06.1234.5678', P('06.1234.5678')], ['06 1234 5678', P('06 1234 5678')], ['0612345678', P('0612345678')],
  ['1234AB12', P('1234AB12')], ['1234 AB', P('1234 AB')], ['@lisa_2014', P('@lisa_2014')], ['lisa_2014', P('lisa_2014')], ['a@b.nl', P('a@b.nl')], ['https://a.nl/b', P('https://a.nl/b')],
  ['1-1-2015', P('1-1-2015')], ['3-3-15', P('3-3-15')], ['3.3.2015', P('3.3.2015')], ['12/03/2015', P('12/03/2015')], ['zin 3: 1-1-2015', 'zin 3: ' + P('1-1-2015')],
  ['12 maart 2015', P('12 maart 2015')], ['Dorpsstraat 14 Zwolle', P('Dorpsstraat 14 Zwolle')], ['ik heet Sanne Bakker', P('ik heet Sanne Bakker')],
  ['Eigen aanpak: misschien', P('Eigen aanpak: misschien')], ['lisa2015.de', P('lisa2015.de')], ['1234567', P('1234567')],
  ['hond', 'hond', '<b>hond</b>'], ['Zwolle', 'Zwolle', 'Zwolle'], ['zwole', 'zwole', 'Zwolle'], ['Noord-Holland', 'Noord-Holland', 'Noord-Holland'],
  ['Amsterdam', 'Amsterdam', 'de hoofdstad Amsterdam'], ['zin 3: liep', 'zin 3: liep', 'liep'], ['stap 2: 45', 'stap 2: 45'], ['stap 2: Lisa', 'stap 2: ' + P('Lisa')],
  // GV3-01/02/03 (keuring 16, ronde 3): een los woord alleen als het op het goede antwoord lijkt; geen telefoonnummer als rijtje
  ['Lisa', P('Lisa')], ['Mohammed', P('Mohammed')], ['Lisa', P('Lisa'), '12'], ['Mohammed', P('Mohammed'), 'molen'], ['zin 3: Lisa', 'zin 3: ' + P('Lisa')],
  ['zin 3: Lisa', 'zin 3: ' + P('Lisa'), 'loopt'], ['zin 12: Mohammed', 'zin 12: ' + P('Mohammed')], ['LisaDeVries', P('LisaDeVries'), 'LisaDeVries'],
  ['Lisa-de-Vries', P('Lisa-de-Vries'), 'Lisa-de-Vries'], ['ikheet-lisa-devries', P('ikheet-lisa-devries')], ['LisaJansen', P('LisaJansen'), 'Lisa Jansen'],
  ['ikheetlisadevries', P('ikheetlisadevries')], ["Lisa's", P("Lisa's"), "Lisa's"], ['Dorpsstraat', P('Dorpsstraat')], ['Zwolle', P('Zwolle')], ['Zwolle', P('Zwolle'), '12'],
  ['gepest', P('gepest')], ['mishandeld', P('mishandeld'), 'handel'], ['zin 3: gepest', 'zin 3: ' + P('gepest')], ['06,12,34,56,78', P('06,12,34,56,78')],
  ['06 > 12 > 34 > 56 > 78', P('06 > 12 > 34 > 56 > 78')], ['06;12;34;56;78', P('06;12;34;56;78')], ['zin 3: 06,12,34,56,78', 'zin 3: ' + P('06,12,34,56,78')],
  ['6,12,34,56,78', P('6,12,34,56,78')], ['06-12', '06-12'],
  // GV4-01/04 (keuring 16, ronde 4): korte woorden in 'juist' tellen niet, kleinere marge, stoplijst; spelfouten blijven
  ['Koen', P('Koen'), 'Grieken en Romeinen'], ['Elin', P('Elin'), 'Grieken en Romeinen'], ['Mila', P('Mila'), '82 min'], ['Mia', P('Mia'), '82 min'],
  ['Nina', P('Nina'), '82 min'], ['Finn', P('Finn'), '82 min'], ['Daan', P('Daan'), 'Commissaris van de Koning'], ['Jan', P('Jan'), 'Commissaris van de Koning'],
  ['Can', P('Can'), 'Commissaris van de Koning'], ['Lisa', P('Lisa'), 'Hij liest een boek'], ['Saar', P('Saar'), 'kaas'], ['Lisa', P('Lisa'), 'Lies'],
  ['gepest', P('gepest'), 'gepast'], ['Gepest', P('Gepest'), 'gepakt'], ['misbruikt', P('misbruikt'), 'misbruik'], ['gepest', P('gepest'), 'gepest'],
  ['scool', 'scool', 'school'], ['polietie', 'polietie', 'politie'], ['freind', 'freind', 'friend'], ['bycicle', 'bycicle', 'bicycle'],
  ['gebeurd', 'gebeurd', 'gebeurt'], ['zin 2: loopt', 'zin 2: loopt', 'liep loopt']];

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);

// ---------- database met de Supabase-onderdelen die de migratie nodig heeft ----------
const { pg, q, db } = await maakDb();
ok(true, 'migratie');
// iets uitvoeren als ingelogde gebruiker (zoals de website via de API zou doen)
async function als(id, sql, p = [], aal = 'aal1') {
  return pg.transaction(async tx => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(id ? { sub: id, role: 'authenticated', aal } : { role: 'anon' })]);
    await tx.query(`set local role ${id ? 'authenticated' : 'anon'}`);
    return (await tx.query(sql, p)).rows;
  });
}
const mislukt = async (fn) => { try { await fn(); return false; } catch (e) { return e.message || true; } };

async function nieuweGebruiker(email) { return (await q('insert into auth.users(email) values ($1) returning id', [email]))[0].id; }

// ---------- nagebootste Mollie ----------
const M = { klanten: {}, betalingen: {}, abonnementen: {}, gestopt: [], mandatenIn: [], terug: [], n: 0 };
const mollie = {
  testmodus: true,
  async maakKlant(metadata) { const id = 'cst_test' + (++M.n).toString().padStart(6, '0'); M.klanten[id] = { id, metadata }; return { id }; },
  async maakBetaling(b) { const id = 'tr_test' + (++M.n).toString().padStart(6, '0'); M.betalingen[id] = Object.assign({ id, status: 'open', mandateId: 'mdt_' + M.n }, b); return Object.assign({ _links: { checkout: { href: 'https://www.mollie.com/checkout/select-method/' + id } } }, M.betalingen[id]); },
  async betaling(id) { const p = M.betalingen[id]; if (!p) { const e = new Error('404'); e.status = 404; throw e; } return JSON.parse(JSON.stringify(p)); },
  async maakAbonnement(klant, a) { const id = 'sub_test' + (++M.n); M.abonnementen[id] = Object.assign({ id, klant }, a); return { id }; },
  async wijzigAbonnement(klant, id, w) { if (M.wijzigFout) throw Object.assign(new Error('Mollie 503'), { status: 503 }); Object.assign(M.abonnementen[id], w); return M.abonnementen[id]; },
  async stopAbonnement(klant, id) { M.gestopt.push(id); return null; },
  async terugbetalen(betaling, bedrag, omschrijving, sleutel) { if (M.terug.some(t => t.sleutel === sleutel)) return {}; M.terug.push({ betaling, bedrag, omschrijving, sleutel }); return { id: 're_' + (++M.n) }; },
  async trekMandaatIn(klant, id) { M.mandatenIn.push(id); return null; },
  async betalingenVanKlant(klant) { return { _embedded: { payments: Object.values(M.betalingen).filter(p => p.customerId === klant) } }; },
  async annuleerBetaling(id) { M.betalingen[id].status = 'canceled'; (M.geannuleerd = M.geannuleerd || []).push(id); return M.betalingen[id]; },
};

// ---------- deps zoals in productie, maar met de nagebootste onderdelen ----------
let NU = new Date();
const tokens = {}, WW = {};                                   // inlogtoken → gebruiker (nabootsing van Supabase Auth)
const deps = {
  db, mollie, nu: () => NU,
  async wie(t) { return tokens[t] || null; },
  async verwijderGebruiker(id) { await q('delete from auth.users where id = $1', [id]); },
  // nabootsing van de beheer-API van Supabase Auth: inlogadres in auth.users, wachtwoord apart (zoals bcrypt in het echt)
  async maakGebruiker({ email, password }) { const id = (await q('insert into auth.users(email) values ($1) returning id', [email]))[0].id; WW[id] = password; return id; },
  async zetInlog(id, { email, password }) { await q('update auth.users set email = $2 where id = $1', [id, email]); WW[id] = password; },
  cfg: { site: 'https://taalenrekenenopniveau.nl', webhookUrl: 'https://x.supabase.co/functions/v1/mollie-webhook',
    appRekenen: 'https://rekenenopniveau.nl/', appTaal: 'https://taal-op-niveau.nl/', appWoordjes: 'https://groefsema1984.github.io/WoordjesopNiveau/', appEngels: 'https://engelsopniveau.nl', appGeschiedenis: 'https://geschiedenisopniveau.nl', appTopo: 'https://topoopniveau.nl', appVerkeer: 'https://verkeeropniveau.nl', appTypen: 'https://typenopniveau.nl', appLezen: 'https://op-niveau.nl/begrijpend-lezen/', appBurgerschap: 'https://burgerschapopniveau.nl', appNatuur: 'https://natuurentechniekopniveau.nl',
    origins: ['https://taalenrekenenopniveau.nl', 'https://rekenenopniveau.nl', 'https://taal-op-niveau.nl', 'https://engelsopniveau.nl', 'https://geschiedenisopniveau.nl', 'https://topoopniveau.nl', 'https://typenopniveau.nl', 'https://natuurentechniekopniveau.nl', 'https://burgerschapopniveau.nl', 'https://op-niveau.nl', 'https://groefsema1984.github.io'], emailSleutel: 'test-sleutel-1234567890' },
};
// nagebootste AI-leesdienst (in productie: Claude in deps.ts)
const LEES = { n: 0, antwoord: null };
deps.leesFoto = async ({ base64, type, taal }) => { LEES.n++; LEES.laatste = { type, taal, lengte: base64.length }; return LEES.antwoord; };
const ouderF = ouderHandler(deps), appF = appHandler(deps), hookF = webhookHandler(deps), woordjesF = woordjesHandler(deps);
async function woordjes(body, origin = 'https://groefsema1984.github.io') {
  const r = await woordjesF(new Request('https://x.supabase.co/functions/v1/woordjes', { method: 'POST', headers: { origin, 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': '10.0.5.5' }, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
}
const SITE = 'https://taalenrekenenopniveau.nl'; let IPN = 0;
async function ouder(token, body, origin = SITE, ipadres = '10.0.7.' + (1 + (++IPN % 200))) {
  const r = await ouderF(new Request('https://x.supabase.co/functions/v1/ouder', { method: 'POST', headers: Object.assign({ origin, 'content-type': 'application/json', 'x-forwarded-for': ipadres }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }));
  return Object.assign({ http: r.status, cors: r.headers.get('access-control-allow-origin') }, await r.json());
}
async function app(appNaam, body, ipadres = '10.0.0.1', origin = 'https://rekenenopniveau.nl') {
  const r = await appF(new Request('https://x.supabase.co/functions/v1/app?app=' + appNaam, { method: 'POST', headers: { origin, 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': ipadres }, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
}
async function hook(id) { return (await hookF(new Request('https://x.supabase.co/functions/v1/mollie-webhook', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'id=' + id }))).status; }
const abVan = async id => (await q('select * from public.abonnementen where ouder_id = $1', [id]))[0];

// =====================================================================
// 1. Regels
// =====================================================================
for (let i = 0; i < 200; i++) { const c = nieuweKoppelcode(); ok(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(c), 'koppelcode-vorm ' + c); }
gelijk(normaliseerKoppelcode(' abcd-efgh '), 'ABCDEFGH', 'koppelcode normaliseren');
gelijk(plusMaanden(new Date('2027-01-31T10:00:00Z'), 1).toISOString().slice(0, 10), '2027-02-28', '31 jan + 1 maand');
gelijk(datumNL(new Date('2026-12-31T23:30:00Z')), '2027-01-01', 'datum in Nederlandse tijd');
ok(!toegang(null).ok, 'geen abonnement = geen toegang');
ok(toegang({ status: 'opgezegd', betaald_tot: new Date(Date.now() + 1e5) }).ok, 'opgezegd: toegang tot de einddatum');
ok(toegang({ pakket: 'taal', status: 'actief', betaald_tot: new Date(Date.now() + 1e5) }, new Date(), 'taal').ok, 'pakket taal: taal open');
ok(!toegang({ pakket: 'taal', status: 'actief', betaald_tot: new Date(Date.now() + 1e5) }, new Date(), 'rekenen').ok, 'pakket taal: rekenen dicht');
ok(toegang({ pakket: 'combi', status: 'actief', betaald_tot: new Date(Date.now() + 1e5) }, new Date(), 'rekenen').ok, 'combi: rekenen open');
ok(!toegang({ status: 'opgezegd', betaald_tot: new Date(Date.now() - 1e5) }).ok, 'opgezegd: daarna dicht');
ok(toegang({ status: 'actief', betaald_tot: new Date(Date.now() - 3 * 864e5) }).ok, 'actief: coulance tijdens de incasso');
ok(!toegang({ status: 'achterstand', betaald_tot: new Date(Date.now() - 8 * 864e5) }).ok, 'achterstand: na 7 dagen dicht');
ok(!toegang({ status: 'wacht_op_betaling', betaald_tot: null }).ok, 'wacht op betaling: dicht');

// Mollie-client: juiste adressen en kopregels
{ const log = []; const mc = mollieClient('test_abcdefghijklmnopqrstuvwxyz12', async (u, o) => { log.push([u, o]); return new Response(JSON.stringify({ id: 'sub_1' }), { status: 201 }); });
  await mc.maakAbonnement('cst_1', { amount: { currency: 'EUR', value: '3.00' } }, 'abonnement-tr_1');
  ok(log[0][0] === 'https://api.mollie.com/v2/customers/cst_1/subscriptions' && log[0][1].headers['Idempotency-Key'] === 'abonnement-tr_1' && log[0][1].headers.Authorization.startsWith('Bearer test_'), 'Mollie-client: abonnement met idempotentiesleutel');
  ok(await mislukt(() => mollieClient('')), 'Mollie-client: zonder sleutel weigeren');
  const fout = mollieClient('live_abcdefghijklmnopqrstuvwxyz12', async () => new Response(JSON.stringify({ detail: 'nee' }), { status: 422 }));
  ok((await mislukt(() => fout.betaling('tr_1'))).includes('422'), 'Mollie-client: fout doorgeven'); }

// Woordjes op Niveau: los pakket of extra module (prijs per kind, met gezinskorting)
gelijk(tarief('woordjes', 'maand', 1).bedrag, '1.50', 'Woordjes los: €1,50 per maand');
gelijk(tarief('woordjes', 'jaar', 2).bedrag, '21.60', 'Woordjes los, 2 kinderen per jaar: €12 + €9,60');
gelijk([tarief('combi', 'maand', 1, ['woordjes']).bedrag, tarief('taal', 'maand', 2, ['woordjes']).bedrag, tarief('rekenen', 'jaar', 1, 'woordjes').bedrag], ['7.45', '9.81', '41.00'], 'Woordjes erbij: +€1,50/maand of +€12/jaar per kind, met gezinskorting');
gelijk(tarief('combi', 'maand', 1, ['woordjes']).apps, ['rekenen', 'taal', 'woordjes'], 'extra telt mee in de apps');
gelijk(tarief('combi', 'maand', 1, ['woordjes']).pakketNaam, 'Rekenen + Taal op Niveau + Woordjes', 'naam met extra');
gelijk([schoonExtra(['woordjes', 'woordjes', 'schaak', '__proto__'], 'combi'), schoonExtra(['woordjes'], 'woordjes'), schoonExtra('woordjes', 'taal'), schoonExtra(null, 'taal')], [['woordjes'], [], ['woordjes'], []], 'alleen bekende extra\'s, niet dubbel, niet bij het eigen pakket');
gelijk(tarief('woordjes', 'maand', 1, ['woordjes']).bedrag, '1.50', 'Woordjes los + Woordjes extra: niet dubbel betalen');
// Engels op Niveau: los (zelfde prijs als Rekenen of Taal) of erbij bij een ander pakket
gelijk([tarief('engels', 'maand', 1).bedrag, tarief('engels', 'jaar', 1).bedrag, tarief('engels', 'maand', 2).bedrag], ['3.95', '29.00', '7.11'], 'Engels los: €3,95 per maand, €29 per jaar, met gezinskorting');
gelijk([tarief('combi', 'maand', 1, ['engels']).bedrag, tarief('taal', 'jaar', 1, ['engels']).bedrag, tarief('combi', 'maand', 1, ['woordjes', 'engels']).bedrag], ['7.45', '39.00', '8.95'], 'Engels erbij telt mee in de staffel (Sander 7-12)');
gelijk([tarief('combi', 'maand', 1, ['engels', 'woordjes']).apps, tarief('combi', 'maand', 1, ['engels']).pakketNaam], [['rekenen', 'taal', 'engels', 'woordjes'], 'Rekenen + Taal op Niveau + Engels'], 'Engels telt mee in apps en naam');
gelijk([schoonExtra(['engels'], 'engels'), tarief('engels', 'maand', 1, ['engels']).bedrag, schoonExtra(['woordjes'], 'engels')], [[], '3.95', ['woordjes']], 'Engels los + Engels extra: niet dubbel; Woordjes kan wel bij Engels');
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(!toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'engels').ok && toegang({ status: 'actief', pakket: 'taal', extra: ['engels'], betaald_tot: tot }, new Date(), 'engels').ok
    && toegang({ status: 'actief', pakket: 'engels', extra: [], betaald_tot: tot }, new Date(), 'engels').ok && !toegang({ status: 'actief', pakket: 'engels', betaald_tot: tot }, new Date(), 'taal').ok, 'toegang tot Engels alleen met pakket of extra'); }
// Geschiedenis op Niveau: zelfde opzet als Engels (los of erbij)
gelijk([tarief('geschiedenis', 'maand', 1).bedrag, tarief('geschiedenis', 'jaar', 2).bedrag, tarief('combi', 'maand', 1, ['geschiedenis']).bedrag, tarief('combi', 'jaar', 1, ['engels', 'geschiedenis']).bedrag], ['3.95', '52.20', '9.90', '73.00'], 'Geschiedenis los en erbij: €3,95/€29 per kind, met gezinskorting');
gelijk([schoonExtra(['geschiedenis'], 'geschiedenis'), tarief('geschiedenis', 'maand', 1, ['engels']).apps], [[], ['geschiedenis', 'engels']], 'Geschiedenis los + extra niet dubbel; Engels kan erbij');
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(!toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'geschiedenis').ok && toegang({ status: 'actief', pakket: 'rekenen', extra: ['geschiedenis'], betaald_tot: tot }, new Date(), 'geschiedenis').ok
    && toegang({ status: 'actief', pakket: 'geschiedenis', extra: [], betaald_tot: tot }, new Date(), 'geschiedenis').ok, 'toegang tot Geschiedenis alleen met pakket of extra'); }
// Topo op Niveau: zelfde opzet als Geschiedenis (los of erbij)
gelijk([tarief('topo', 'maand', 1).bedrag, tarief('topo', 'jaar', 2).bedrag, tarief('combi', 'maand', 1, ['topo']).bedrag, tarief('rekenen', 'maand', 1, ['geschiedenis', 'topo']).bedrag], ['3.95', '52.20', '7.45', '9.90'], 'Topo los en erbij: €3,95/€29 per kind, met gezinskorting en staffel');
gelijk([tarief('rekenen', 'jaar', 1, ['topo']).bedrag, tarief('taal', 'maand', 1, ['topo']).bedrag, tarief('combi', 'jaar', 1, ['topo']).bedrag, tarief('combi', 'maand', 1, ['topo']).bedrag, tarief('combi', 'jaar', 2, ['topo']).bedrag],
  ['39.00', '5.95', '44.00', '7.45', '79.20'], 'staffel Rekenen/Taal/Topo: 1 app €3,95/€29, 2 apps €5,95/€39, 3 apps €7,45/€44 (2e kind 20% korting)');
gelijk([schoonExtra(['topo'], 'topo'), tarief('topo', 'maand', 1, ['engels']).apps], [[], ['topo', 'engels']], 'Topo los + extra niet dubbel; Engels kan erbij');
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(!toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'topo').ok && toegang({ status: 'actief', pakket: 'taal', extra: ['topo'], betaald_tot: tot }, new Date(), 'topo').ok
    && toegang({ status: 'actief', pakket: 'topo', extra: [], betaald_tot: tot }, new Date(), 'topo').ok && !toegang({ status: 'actief', pakket: 'topo', extra: [], betaald_tot: tot }, new Date(), 'rekenen').ok, 'toegang tot Topo alleen met pakket of extra'); }
// Verkeer op Niveau: zelfde opzet als Topo (los of erbij)
gelijk([tarief('verkeer', 'maand', 1).bedrag, tarief('verkeer', 'jaar', 2).bedrag, tarief('combi', 'maand', 1, ['verkeer']).bedrag, tarief('rekenen', 'maand', 1, ['topo', 'verkeer']).bedrag], ['3.95', '52.20', '9.90', '9.90'], 'Verkeer los en erbij: €3,95/€29 per kind, met gezinskorting (Topo erbij bij Rekenen volgens staffel +€2)');
gelijk([schoonExtra(['verkeer'], 'verkeer'), tarief('verkeer', 'maand', 1, ['topo']).apps], [[], ['verkeer', 'topo']], 'Verkeer los + extra niet dubbel; Topo kan erbij');
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(!toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'verkeer').ok && toegang({ status: 'actief', pakket: 'taal', extra: ['verkeer'], betaald_tot: tot }, new Date(), 'verkeer').ok
    && toegang({ status: 'actief', pakket: 'verkeer', extra: [], betaald_tot: tot }, new Date(), 'verkeer').ok && !toegang({ status: 'actief', pakket: 'verkeer', extra: [], betaald_tot: tot }, new Date(), 'rekenen').ok, 'toegang tot Verkeer alleen met pakket of extra'); }
// Typen op Niveau: zelfde opzet als Topo en Verkeer (los of erbij)
gelijk([tarief('typen', 'maand', 1).bedrag, tarief('typen', 'jaar', 2).bedrag, tarief('combi', 'maand', 1, ['typen']).bedrag, tarief('rekenen', 'maand', 1, ['verkeer', 'typen']).bedrag], ['3.95', '52.20', '9.90', '11.85'], 'Typen los en erbij: €3,95/€29 per kind, met gezinskorting');
gelijk([schoonExtra(['typen'], 'typen'), tarief('typen', 'maand', 1, ['topo']).apps], [[], ['typen', 'topo']], 'Typen los + extra niet dubbel; Topo kan erbij');
// Natuur & Techniek op Niveau: zelfde opzet als Typen (los of erbij)
gelijk([tarief('natuur', 'maand', 1).bedrag, tarief('natuur', 'jaar', 2).bedrag, tarief('combi', 'maand', 1, ['natuur']).bedrag, tarief('rekenen', 'maand', 1, ['typen', 'natuur']).bedrag], ['3.95', '52.20', '9.90', '11.85'], 'Natuur & Techniek los en erbij: €3,95/€29 per kind, met gezinskorting');
gelijk([schoonExtra(['natuur'], 'natuur'), tarief('natuur', 'maand', 1, ['typen']).apps], [[], ['natuur', 'typen']], 'Natuur los + extra niet dubbel; Typen kan erbij');
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(!toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'natuur').ok && toegang({ status: 'actief', pakket: 'rekenen', extra: ['natuur'], betaald_tot: tot }, new Date(), 'natuur').ok
    && toegang({ status: 'actief', pakket: 'natuur', extra: [], betaald_tot: tot }, new Date(), 'natuur').ok && !toegang({ status: 'actief', pakket: 'natuur', extra: [], betaald_tot: tot }, new Date(), 'taal').ok, 'toegang tot Natuur & Techniek alleen met pakket of extra'); }
// Burgerschap op Niveau: zelfde opzet als Typen en Natuur & Techniek (los of erbij)
gelijk([tarief('burgerschap', 'maand', 1).bedrag, tarief('burgerschap', 'jaar', 2).bedrag, tarief('combi', 'maand', 1, ['burgerschap']).bedrag, tarief('rekenen', 'maand', 1, ['natuur', 'burgerschap']).bedrag], ['3.95', '52.20', '9.90', '11.85'], 'Burgerschap los en erbij: €3,95/€29 per kind, met gezinskorting');
gelijk([schoonExtra(['burgerschap'], 'burgerschap'), tarief('burgerschap', 'maand', 1, ['topo']).apps], [[], ['burgerschap', 'topo']], 'Burgerschap los + extra niet dubbel; Topo kan erbij');
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(!toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'burgerschap').ok && toegang({ status: 'actief', pakket: 'taal', extra: ['burgerschap'], betaald_tot: tot }, new Date(), 'burgerschap').ok
    && toegang({ status: 'actief', pakket: 'burgerschap', extra: [], betaald_tot: tot }, new Date(), 'burgerschap').ok && !toegang({ status: 'actief', pakket: 'burgerschap', extra: [], betaald_tot: tot }, new Date(), 'rekenen').ok, 'toegang tot Burgerschap alleen met pakket of extra'); }
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(!toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'typen').ok && toegang({ status: 'actief', pakket: 'taal', extra: ['typen'], betaald_tot: tot }, new Date(), 'typen').ok
    && toegang({ status: 'actief', pakket: 'typen', extra: [], betaald_tot: tot }, new Date(), 'typen').ok && !toegang({ status: 'actief', pakket: 'typen', extra: [], betaald_tot: tot }, new Date(), 'rekenen').ok, 'toegang tot Typen alleen met pakket of extra'); }
ok(mogelijkeBedragen('taal', 'jaar').includes('39.00') && mogelijkeBedragen('taal', 'jaar').includes('51.00'), 'termijnbedragen met Engels (staffel) en Woordjes erbij');
// staffel met Engels (Sander 7-12): elke combinatie van Rekenen, Taal, Topo en Engels; 4 apps €8,95 per maand
gelijk(['engels', 'combi', 'rekenen', 'topo'].map((pk, i) => tarief(pk, 'maand', 1, [[], ['engels'], ['topo', 'engels'], ['engels']][i]).bedrag), ['3.95', '7.45', '7.45', '5.95'], 'staffel met Engels: 1, 3, 3 en 2 apps per maand');
gelijk([tarief('combi', 'maand', 1, ['topo', 'engels']).bedrag, tarief('combi', 'jaar', 1, ['engels']).bedrag, tarief('rekenen', 'maand', 1, ['engels', 'geschiedenis']).bedrag], ['8.95', '44.00', '9.90'], '4 apps €8,95 per maand; andere apps los erbij');
gelijk([pakketUitApps(['rekenen', 'taal', 'topo', 'engels'], 'jaar'), pakketUitApps(['rekenen', 'taal', 'topo', 'engels'], 'maand'), pakketUitApps(['topo', 'engels'], 'maand')], [{ pakket: 'compleet', extra: [] }, { pakket: 'compleet', extra: [] }, { pakket: 'engels', extra: ['topo'] }], 'Rekenen, Taal en Topo erin = Compleet, per jaar en per maand; oude combinaties blijven werken');
{ const tot = new Date(Date.now() + 864e5).toISOString(); ok(toegang({ status: 'actief', pakket: 'compleet', extra: [], betaald_tot: tot }, new Date(), 'engels').ok, 'Compleet geeft ook Engels'); }
ok(mogelijkeBedragen('combi', 'maand').includes('5.95') && mogelijkeBedragen('combi', 'maand').includes('7.45') && !mogelijkeBedragen('woordjes', 'maand').includes('3.00'), 'termijnbedragen met en zonder extra');
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(!toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'woordjes').ok, 'combi zonder extra: geen Woordjes');
  ok(toegang({ status: 'actief', pakket: 'combi', extra: ['woordjes'], betaald_tot: tot }, new Date(), 'woordjes').ok, 'combi met extra: wel Woordjes');
  ok(toegang({ status: 'actief', pakket: 'woordjes', extra: [], betaald_tot: tot }, new Date(), 'woordjes').ok && !toegang({ status: 'actief', pakket: 'woordjes', betaald_tot: tot }, new Date(), 'rekenen').ok, 'pakket Woordjes: alleen Woordjes'); }

// de prijzen op de website (js/tarieven.js) moeten gelijk zijn aan die van de server
{ const { readFileSync } = await import('node:fs');
  const T = new Function(readFileSync(new URL('../site/js/tarieven.js', import.meta.url), 'utf8') + '; return { TARIEVEN, gezinsprijs };')();
  const R = await import('../supabase/functions/_shared/regels.js');
  gelijk(T.TARIEVEN.staffel, R.STAFFEL, 'website kent dezelfde staffel als de server');
  gelijk([T.TARIEVEN.pakketten, T.TARIEVEN.korting, T.TARIEVEN.proefDagen], [R.PRIJZEN, R.GEZINSKORTING, R.PROEF.dagen], 'website toont dezelfde prijzen, kortingen en proefduur als de server');
  gelijk(Object.fromEntries(Object.entries(R.EXTRA).map(([k, x]) => [k, { maand: x.maand, jaar: x.jaar }])), T.TARIEVEN.extra, 'website toont dezelfde prijs voor extra modules');
  let zelfde = true; for (const pk of ['rekenen', 'taal', 'combi', 'woordjes', 'engels', 'geschiedenis', 'topo', 'verkeer', 'typen', 'natuur', 'burgerschap']) for (const pl of ['maand', 'jaar']) for (let n = 1; n <= 4; n++) for (const ex of [[], ['woordjes'], ['engels'], ['engels', 'woordjes'], ['geschiedenis'], ['engels', 'geschiedenis', 'woordjes'], ['topo'], ['geschiedenis', 'topo'], ['typen'], ['verkeer', 'typen'], ['burgerschap'], ['natuur', 'burgerschap']])
    if ((T.gezinsprijs(pk, pl, n, T.TARIEVEN, ex).totaal / 100).toFixed(2) !== R.tarief(pk, pl, n, ex).bedrag) zelfde = false;
  ok(zelfde, 'website rekent de gezinsprijs hetzelfde uit als de server'); }

// =====================================================================
// 2. Row Level Security
// =====================================================================
const A = await nieuweGebruiker('anna@voorbeeld.nl'), B = await nieuweGebruiker('bob@voorbeeld.nl');
tokens.tA = { id: A, email: 'anna@voorbeeld.nl' }; tokens.tB = { id: B, email: 'bob@voorbeeld.nl' };
gelijk((await q('select count(*)::int n from public.ouders'))[0].n, 2, 'trigger maakt ouder aan');
// kinderen toevoegen en verwijderen gaat via de serverfunctie (dan klopt de gezinsprijs bij Mollie meteen)
ok(await mislukt(() => als(A, `insert into public.kinderen(bijnaam, groep) values ('X','groep 3')`)), 'ouder kan niet zelf rechtstreeks een kind invoegen');
let rk = await ouder('tA', { actie: 'kind_toevoegen', naam: 'Mila', groep: 'groep 5' }); ok(rk.ok && rk.kind.id, 'kind toevoegen via de server');
ok((await ouder('tA', { actie: 'kind_toevoegen', naam: 'mila', groep: 'groep 5' })).http === 409, 'zelfde bijnaam niet twee keer (dubbel tikken)');
const kA = (await q('select id, ouder_id from public.kinderen where id = $1', [rk.kind.id]))[0];
gelijk(kA.ouder_id, A, 'kind krijgt automatisch de eigen ouder');
const kB = (await ouder('tB', { actie: 'kind_toevoegen', naam: 'Sam', groep: 'klas 2 havo' })).kind;
gelijk((await als(A, 'select bijnaam from public.kinderen')).map(r => r.bijnaam), ['Mila'], 'A ziet alleen eigen kind');
gelijk((await als(null, 'select * from public.kinderen').catch(() => 'geweigerd')), 'geweigerd', 'anoniem: geen toegang tot kinderen');
gelijk((await als(A, `update public.kinderen set bijnaam = 'Hack' where id = $1 returning id`, [kB.id])).length, 0, 'A kan kind van B niet wijzigen');
ok(await mislukt(() => als(A, `delete from public.kinderen where id = $1`, [kA.id])), 'ouder kan niet zelf rechtstreeks een kind wissen');
gelijk((await ouder('tA', { actie: 'kind_verwijderen', kind: kB.id })).http, 404, 'A kan kind van B niet wissen');
ok(await mislukt(() => als(A, `update public.kinderen set ouder_id = $2 where id = $1`, [kA.id, B])), 'ouder_id niet te wijzigen');
gelijk((await als(A, `update public.kinderen set bijnaam = 'Mila' where id = $1 returning id`, [kA.id])).length, 1, 'eigen kind hernoemen mag');
ok(!(await ouder('tA', { actie: 'kind_toevoegen', naam: 'X', groep: 'groep 9' })).ok, 'alleen geldige groepen');
ok(!(await ouder('tA', { actie: 'kind_toevoegen', naam: '<script>', groep: 'groep 3' })).ok, 'geen HTML in naam');
ok(!(await ouder('tA', { actie: 'kind_toevoegen', bijnaam: 'Een heel lange naam van meer dan twintig', groep: 'groep 3' })).ok, 'bijnaam hooguit 20 tekens');
const extra = [];
for (const n of ['B2', 'C3', 'D4']) extra.push((await ouder('tA', { actie: 'kind_toevoegen', naam: n, groep: 'groep 3' })).kind.id);
ok(!(await ouder('tA', { actie: 'kind_toevoegen', naam: 'E5', groep: 'groep 3' })).ok, 'hooguit 4 kinderen');
for (const id of extra) ok((await ouder('tA', { actie: 'kind_verwijderen', kind: id })).ok, 'kind verwijderen via de server');
ok(await mislukt(() => als(A, `insert into public.abonnementen(ouder_id, plan, status, betaald_tot) values ($1,'jaar','actief', now() + interval '1 year')`, [A])), 'ouder kan zichzelf geen abonnement geven');
ok(await mislukt(() => als(A, `update public.ouders set proef_gebruikt = false`)), 'ouder kan proefvlag niet wijzigen');
ok(await mislukt(() => als(A, `insert into public.betalingen(mollie_id, soort, bedrag, status) values ('tr_x','termijn',3,'paid')`)), 'ouder kan geen betaling invoeren');
ok(await mislukt(() => als(A, 'select * from prive.koppelcodes')), 'koppelcodes onbereikbaar');
ok(await mislukt(() => als(A, 'select * from public.leer_events')) || (await als(A, 'select * from public.leer_events')).length === 0, 'antwoorden alleen voor beheer');
ok(await mislukt(() => als(A, 'select beheer_overzicht()')), 'beheeroverzicht geweigerd voor ouder');
ok(await mislukt(() => als(A, 'select public.heeft_toegang($1)', [B])), 'ouder kan niet opvragen of een ander betaalt');
ok(await mislukt(() => als(null, 'select public.trek_apparaat_in(gen_random_uuid())')), 'anoniem kan geen functies aanroepen');

// =====================================================================
// 3. Abonnement starten met proefperiode
// =====================================================================
let r = await ouder('tA', { actie: 'status' });
ok(r.ok && r.proefMogelijk && !r.toegang.ok, 'status: proef mogelijk, nog geen toegang');
gelijk(r.cors, SITE, 'CORS voor de eigen site');
r = await ouder('fout', { actie: 'status' }); gelijk(r.http, 401, 'zonder geldig inlogtoken: 401');
r = await ouder('tA', { actie: 'status' }, 'https://kwaadaardig.example'); gelijk(r.http, 403, 'vreemde website geweigerd');
r = await ouder('tA', { actie: 'start', pakket: 'combi', plan: 'maand', akkoord: 'oud', directStarten: true }); ok(!r.ok, 'zonder akkoord voorwaarden geen start');
r = await ouder('tA', { actie: 'start', pakket: 'combi', plan: 'gratis', akkoord: VOORWAARDEN_VERSIE, directStarten: true }); ok(!r.ok, 'onbekend plan geweigerd');
r = await ouder('tA', { actie: 'start', pakket: 'combi', plan: 'maand', akkoord: VOORWAARDEN_VERSIE, directStarten: true, bedrag: '0.01' });
ok(r.ok && r.betaalUrl.startsWith('https://www.mollie.com/'), 'start geeft Mollie-betaallink');
for (const pk of ['__proto__', 'constructor', 'alles', undefined]) { const x = await ouder('tA', { actie: 'start', pakket: pk, plan: 'maand', akkoord: VOORWAARDEN_VERSIE, directStarten: true }); ok(!x.ok, 'onbekend pakket geweigerd: ' + pk); }
const p1 = Object.values(M.betalingen).at(-1);
gelijk(p1.redirectUrl, SITE + '/account.html?betaling=terug', 'na betalen terug naar de basissite');
gelijk([p1.amount.value, p1.method, p1.sequenceType], ['0.01', 'ideal', 'first'], 'gratis proef: alleen €0,01 rekeningcontrole via iDEAL als eerste betaling (mandaat)');
gelijk((await abVan(A)).status, 'wacht_op_betaling', 'abonnement wacht op betaling');
r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'rekenen' }); gelijk(r.http, 402, 'koppelen pas na betaling');

// webhook met nep-id of onbekende betaling: 200, verder niets
gelijk(await hook('tr_bestaatniet1'), 200, 'onbekende betaling: 200');
gelijk(await hook('<script>'), 200, 'ongeldig id: 200');

// betaling mislukt → terug naar af
M.betalingen[p1.id].status = 'expired'; gelijk(await hook(p1.id), 200, 'webhook verlopen');
gelijk((await abVan(A)).status, 'beeindigd', 'verlopen betaling: geen abonnement');
r = await ouder('tA', { actie: 'status' }); ok(r.proefMogelijk, 'proef nog steeds mogelijk na mislukte betaling');

// opnieuw, nu betaald
r = await ouder('tA', { actie: 'start', pakket: 'combi', plan: 'maand', akkoord: VOORWAARDEN_VERSIE, directStarten: true }, 'https://op-niveau.nl');
const p2 = Object.values(M.betalingen).at(-1);
gelijk(p2.redirectUrl, 'https://op-niveau.nl/account.html?betaling=terug', 'aangemeld op op-niveau.nl: na betalen terug naar op-niveau.nl'); M.betalingen[p2.id].status = 'paid'; M.betalingen[p2.id].paidAt = NU.toISOString();
gelijk(await hook(p2.id), 200, 'webhook betaald');
let ab = await abVan(A);
gelijk(ab.status, 'proef', 'status proef');
ok(Math.abs(+ab.proef_eind - (+NU + 7 * 864e5)) < 5000, 'proef duurt 7 dagen');
const sub = M.abonnementen[ab.mollie_abonnement];
gelijk([sub.amount.value, sub.interval, sub.startDate], ['5.95', '1 month', datumNL(+NU + 7 * 864e5)], 'Mollie-abonnement combi €5,95/maand start na de proef');
gelijk((await abVan(A)).pakket, 'combi', 'pakket combi vastgelegd');
// gezinskorting: tweede kind 20% korting, derde 30%, vierde 40%; de incasso past zich meteen aan
gelijk(Number((await abVan(A)).bedrag).toFixed(2), '5.95', 'één kind: €5,95 per maand');
const k2 = (await ouder('tA', { actie: 'kind_toevoegen', naam: 'Tim', groep: 'groep 3' })).kind;
gelijk([M.abonnementen[ab.mollie_abonnement].amount.value, Number((await abVan(A)).bedrag).toFixed(2)], ['10.71', '10.71'], 'tweede kind: €5,95 + €4,76 = €10,71, ook bij Mollie');
const k3 = (await ouder('tA', { actie: 'kind_toevoegen', naam: 'Fien', groep: 'groep 4' })).kind;
gelijk(M.abonnementen[ab.mollie_abonnement].amount.value, '14.88', 'derde kind: + €4,17 = €14,88');
const k4 = (await ouder('tA', { actie: 'kind_toevoegen', naam: 'Bo', groep: 'groep 6' })).kind;
gelijk(M.abonnementen[ab.mollie_abonnement].amount.value, '18.45', 'vierde kind: + €3,57 = €18,45');
for (const k of [k4, k3]) await ouder('tA', { actie: 'kind_verwijderen', kind: k.id });
gelijk(M.abonnementen[ab.mollie_abonnement].amount.value, '10.71', 'kinderen weg: prijs gaat weer omlaag');
M.wijzigFout = true; ok((await ouder('tA', { actie: 'kind_verwijderen', kind: k2.id })).ok, 'kind verwijderen lukt ook als Mollie even niet bereikbaar is'); M.wijzigFout = false;
gelijk(M.abonnementen[ab.mollie_abonnement].amount.value, '10.71', 'Mollie even onbereikbaar: bedrag nog oud');
await ouder('tA', { actie: 'status' });
gelijk(M.abonnementen[ab.mollie_abonnement].amount.value, '5.95', 'bij de volgende keer inloggen wordt het bedrag alsnog bijgewerkt');
r = await ouder('tA', { actie: 'status' }); ok(r.kinderen === 1 && r.abonnement.bedrag === '5.95' && r.prijzen.korting[1] === 0.2, 'status toont aantal kinderen, bedrag en kortingen');
gelijk(await hook(p2.id), 200, 'webhook nog eens (herhaling)');
gelijk(Object.keys(M.abonnementen).length, 1, 'herhaalde webhook maakt geen tweede abonnement');
r = await ouder('tA', { actie: 'status' }); ok(r.toegang.ok && !r.proefMogelijk, 'toegang tijdens proef; proef niet nog eens');
r = await ouder('tA', { actie: 'start', pakket: 'combi', plan: 'jaar', akkoord: VOORWAARDEN_VERSIE, directStarten: true }); ok(!r.ok, 'geen tweede abonnement tijdens lopend abonnement');
// twee betaallinks: de oude (p1) wordt alsnog betaald → geen tweede abonnement, wel melding om terug te betalen
M.betalingen[p1.id].status = 'paid'; await q('update public.betalingen set verwerkt = false where mollie_id = $1', [p1.id]);
await hook(p1.id);
gelijk(Object.keys(M.abonnementen).length, 1, 'tweede betaalde link maakt geen tweede abonnement');
ok((await q("select count(*)::int n from public.logboek where soort = 'dubbel_betaald_terugbetalen'"))[0].n === 1, 'dubbele betaling gemeld in het logboek');
ok(M.terug.length === 1 && M.terug[0].omschrijving.includes('dubbel'), 'dubbele betaling vanzelf helemaal terugbetaald');

// vervalste betaling: Mollie-betaling die wij niet gestart hebben, met metadata van A
M.betalingen.tr_vervalst1 = { id: 'tr_vervalst1', status: 'paid', sequenceType: 'first', customerId: 'cst_ander', amount: { currency: 'EUR', value: '0.01' }, metadata: { ouder: B, plan: 'jaar', soort: 'proef' } };
await hook('tr_vervalst1'); ok(!(await abVan(B)), 'betaling die niet van ons komt geeft geen abonnement');

// verkeerd bedrag
await ouder('tB', { actie: 'start', pakket: 'taal', plan: 'jaar', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
const pB = Object.values(M.betalingen).at(-1); Object.assign(M.betalingen[pB.id], { status: 'paid', amount: { currency: 'EUR', value: '0.02' } });
await hook(pB.id); gelijk((await abVan(B)).status, 'wacht_op_betaling', 'betaling met verkeerd bedrag telt niet');
Object.assign(M.betalingen[pB.id], { amount: { currency: 'EUR', value: '0.01' } }); await hook(pB.id);
gelijk((await abVan(B)).status, 'proef', 'B: proef na juiste betaling');
gelijk(M.abonnementen[(await abVan(B)).mollie_abonnement].amount.value, '29.00', 'B: jaarabonnement Taal €29');
r = await ouder('tB', { actie: 'koppelcode', kind: kB.id, app: 'rekenen' }); gelijk(r.http, 402, 'B (alleen Taal): geen koppelcode voor Rekenen');
r = await ouder('tB', { actie: 'koppelcode', kind: kB.id, app: 'taal' }); ok(r.ok, 'B: koppelcode voor Taal wel');
r = await app('rekenen', { actie: 'koppel', code: r.code }); ok(!r.ok, 'taalcode werkt niet in de rekenapp');
{ const l = await ouder('tB', { actie: 'koppellinks' });
  ok(l.ok && l.kinderen.length >= 1 && l.kinderen.every(k => k.links.length === 1 && k.links[0].app === 'taal' && k.links[0].link.endsWith('?koppel=' + k.links[0].code)), 'koppellinks: per kind alleen de apps in het pakket (Taal)');
  ok(l.verloopt - Date.now() > 6.9 * 864e5, 'koppellink 7 dagen geldig');
  const x = await app('taal', { actie: 'koppel', code: l.kinderen[0].links[0].code }); ok(x.ok, 'koppellink werkt in de app');
  const y = await app('taal', { actie: 'koppel', code: l.kinderen[0].links[0].code }); ok(!y.ok, 'koppellink werkt maar één keer');
  const h = await app('taal', { actie: 'koppel', id: x.id, token: x.code }); ok(h.ok && h.id === x.id && h.code === x.code && h.naam === x.naam, 'apparaatsleutel haalt koppeling opnieuw op (koppelen in één keer)');
  const h2 = await app('taal', { actie: 'koppel', id: x.id, token: x.code }); ok(h2.ok, 'apparaatsleutel werkt vaker');
  const h3 = await app('rekenen', { actie: 'koppel', id: x.id, token: x.code }); ok(!h3.ok && h3.http === 401, 'apparaatsleutel van Taal werkt niet in Rekenen');
  const h4 = await app('taal', { actie: 'koppel', id: x.id, token: 'fout' + x.code }); ok(!h4.ok && h4.http === 401, 'verkeerde apparaatsleutel geweigerd');
  await q('delete from public.apparaten where kind_id = $1', [l.kinderen[0].id]);
  // één code voor alle vakken
  const kc = l.kinderen[0].code; ok(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(kc || ''), 'koppellinks: één koppelcode per kind voor alle vakken');
  const a1 = await app('alle', { actie: 'koppelalles', code: kc.toLowerCase() });
  ok(a1.ok && a1.id === l.kinderen[0].id && Object.keys(a1.sleutels).join() === 'taal', 'koppelcode alle vakken: sleutel voor elk open vak (alleen Taal)');
  ok(typeof a1.groep === 'string' && a1.groep.length > 0, 'koppelcode alle vakken geeft de groep van de ouder mee');
  const a2 = await app('taal', { actie: 'koppel', id: a1.sleutels.taal.i, token: a1.sleutels.taal.t }); ok(a2.ok && a2.id === a1.id, 'sleutel uit koppelcode alle vakken werkt in het vak');
  // vakken erbij zonder opnieuw koppelen (Sander 15-12)
  const vb0 = await app('alle', { actie: 'vakkenbij', sleutel: a1.sleutels.taal, heeft: ['taal'] });
  ok(vb0.ok && Object.keys(vb0.sleutels).length === 0, 'vakkenbij: niets nieuws open, geen sleutels');
  await q("update public.abonnementen set pakket = 'compleet' where ouder_id = (select ouder_id from public.kinderen where id = $1)", [a1.id]);
  const vb1 = await app('alle', { actie: 'vakkenbij', sleutel: a1.sleutels.taal, heeft: ['taal'] });
  const bij = Object.keys((vb1 && vb1.sleutels) || {});
  ok(vb1.ok && bij.includes('rekenen') && !bij.includes('taal'), 'vakkenbij: na overstap naar Compleet sleutels voor de nieuwe vakken (' + bij + ')');
  const vb2 = await app('rekenen', { actie: 'koppel', id: vb1.sleutels.rekenen.i, token: vb1.sleutels.rekenen.t }); ok(vb2.ok && vb2.id === a1.id, 'nieuwe sleutel werkt in het nieuwe vak');
  const vb3 = await app('alle', { actie: 'vakkenbij', sleutel: a1.sleutels.taal, heeft: ['taal'].concat(bij) });
  ok(vb3.ok && Object.keys(vb3.sleutels).length === 0, 'vakkenbij: alles al binnen, geen nieuwe apparaatplekken');
  const vb4 = await app('alle', { actie: 'vakkenbij', sleutel: { i: a1.id, t: 'fout' }, heeft: [] }, '10.0.8.1'); ok(!vb4.ok && vb4.http === 401, 'vakkenbij: verkeerde sleutel geweigerd');
  const vb5 = await app('alle', { actie: 'vakkenbij', sleutel: { i: kB.id === a1.id ? 'x' : kB.id, t: a1.sleutels.taal.t }, heeft: [] }, '10.0.8.2'); ok(!vb5.ok && vb5.http === 401, 'vakkenbij: sleutel van een ander kind geweigerd');
  // groep gaat elk schooljaar vanzelf een groep hoger; na groep 8 kiest het kind één keer vmbo, havo of vwo (Sander 25-12)
  {
    const sj = async t => (await q('select prive.schooljaar($1::timestamptz) as j', [t]))[0].j;
    ok(await sj('2027-07-31T21:59:00Z') === 2026 && await sj('2027-07-31T22:01:00Z') === 2027, 'schooljaar wisselt op 1 augustus 00:00 Nederlandse tijd');
    const ouderId = (await q('select ouder_id from public.kinderen where id = $1', [a1.id]))[0].ouder_id;
    const kind = async (groep, jaar) => { const id = (await q('insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, $2, $3) returning id', [ouderId, 'Mila', groep]))[0].id;
      await q('update public.kinderen set groep_schooljaar = $2 where id = $1', [id, jaar]); return id; };
    const groepVan = async id => (await q('select groep from public.kinderen where id = $1', [id]))[0].groep;
    const nu = (await q('select prive.schooljaar(now()) as j'))[0].j;
    await q('alter table public.kinderen disable trigger kind_controle');   /* alleen hier: meer dan 4 testkinderen bij één ouder */
    const k5 = await kind('groep 5', nu), k3 = await kind('groep 3', nu - 2), kv = await kind('klas 4 vmbo', nu - 1), kh = await kind('klas 3 havo', nu - 1), k8 = await kind('groep 8', nu - 1), kw = await kind('klas 6 vwo', nu - 1);
    ok((await q('select groep_schooljaar from public.kinderen where id = $1', [k3]))[0].groep_schooljaar === nu - 2, 'groep_schooljaar zelf zetten blijft staan (trigger overschrijft hem niet)');
    await q('select prive.groepen_ophogen(now())');
    gelijk([await groepVan(k5), await groepVan(k3), await groepVan(kv), await groepVan(kh), await groepVan(k8), await groepVan(kw)],
      ['groep 5', 'groep 5', 'klas 4 vmbo', 'klas 4 havo', 'groep 8', 'klas 6 vwo'], 'ophogen: zelfde jaar niets, twee jaar terug twee groepen, laatste leerjaar blijft, groep 8 wacht op de keuze');
    await q('select prive.groepen_ophogen(now())');
    ok(await groepVan(k3) === 'groep 5' && await groepVan(kh) === 'klas 4 havo', 'ophogen twee keer op een dag telt niet dubbel');
    await q("update public.kinderen set groep = 'groep 4' where id = $1", [k5]);
    ok((await q('select groep_schooljaar from public.kinderen where id = $1', [k5]))[0].groep_schooljaar === nu, 'ouder past de groep aan: geldt voor dit schooljaar, er komt niets meer bij');
    // apparaat van een kind in groep 8 uit vorig schooljaar
    await q("update public.kinderen set groep = 'groep 8' where id = $1", [a1.id]); await q('update public.kinderen set groep_schooljaar = $2 where id = $1', [a1.id, nu - 1]);
    const vk = await app('alle', { actie: 'vakkenbij', sleutel: a1.sleutels.taal, heeft: ['taal'].concat(bij) }, '10.0.8.3');
    ok(vk.ok && vk.groep === 'groep 8' && vk.kiesKlas === true, 'vakkenbij: groep 8 uit vorig schooljaar vraagt om vmbo, havo of vwo');
    const kf = await app('alle', { actie: 'klaskeuze', sleutel: a1.sleutels.taal, keuze: 'gymnasium' }, '10.0.8.3'); ok(!kf.ok, 'klaskeuze: alleen vmbo, havo of vwo');
    const kk = await app('alle', { actie: 'klaskeuze', sleutel: a1.sleutels.taal, keuze: 'havo' }, '10.0.8.3');
    ok(kk.ok && kk.groep === 'klas 1 havo' && await groepVan(a1.id) === 'klas 1 havo', 'klaskeuze: groep 8 wordt klas 1 havo');
    const kk2 = await app('alle', { actie: 'klaskeuze', sleutel: a1.sleutels.taal, keuze: 'vwo' }, '10.0.8.3');
    ok(kk2.ok && await groepVan(a1.id) === 'klas 1 havo', 'klaskeuze: daarna kan alleen de ouder de groep aanpassen');
    const vk2 = await app('alle', { actie: 'vakkenbij', sleutel: a1.sleutels.taal, heeft: ['taal'].concat(bij) }, '10.0.8.3');
    ok(vk2.ok && vk2.groep === 'klas 1 havo' && vk2.kiesKlas === false, 'vakkenbij: na de keuze geen vraag meer');
    const kx = await app('alle', { actie: 'klaskeuze', sleutel: { i: a1.id, t: 'fout' }, keuze: 'havo' }, '10.0.8.4'); ok(!kx.ok && kx.http === 401, 'klaskeuze: verkeerde sleutel geweigerd');
    await q('delete from public.kinderen where id = any($1)', [[k5, k3, kv, kh, k8, kw]]);
    await q('alter table public.kinderen enable trigger kind_controle');
    await q("update public.kinderen set groep = 'groep 5' where id = $1", [a1.id]);
  }
  await q("update public.abonnementen set pakket = 'taal' where ouder_id = (select ouder_id from public.kinderen where id = $1)", [a1.id]);
  for (let i = 0; i < 4; i++) await app('alle', { actie: 'koppelalles', code: kc }, '10.0.9.' + i);
  const a3 = await app('alle', { actie: 'koppelalles', code: kc }, '10.0.9.9'); ok(!a3.ok, 'koppelcode alle vakken werkt hooguit 5 keer');
  const a4 = await app('alle', { actie: 'koppelalles', code: 'ZZZZ-ZZZZ' }); ok(!a4.ok, 'verkeerde koppelcode alle vakken geweigerd');
  await q('delete from public.apparaten where kind_id = $1', [l.kinderen[0].id]); }
// een rekenapparaat van een kind met alleen Taal (bijv. na overstap van pakket) krijgt geen toegang
{ const t = 'gz_testpakket'; await q('insert into public.apparaten(kind_id, token_hash) values ($1, $2)', [kB.id, await sha256(t)]);
  const x = await app('rekenen', { actie: 'sync2', id: kB.id, code: t, staat: { niv: 1, upd: 1 } });
  ok(x.ok && !x.toegang.ok && x.toegang.status === 'niet_in_pakket', 'rekenapp bij taalpakket: geen toegang, niets opgeslagen');
  await q('delete from public.apparaten where token_hash = $1', [await sha256(t)]); }
gelijk(M.abonnementen[(await abVan(B)).mollie_abonnement].interval, '12 months', 'B: elke 12 maanden');

// =====================================================================
// 4. Kind koppelen en voortgang opslaan
// =====================================================================
r = await ouder('tA', { actie: 'koppelcode', kind: kB.id, app: 'rekenen' }); gelijk(r.http, 404, 'geen koppelcode voor kind van een ander');
r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'rekenen' });
ok(r.ok && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(r.code) && r.link === 'https://rekenenopniveau.nl/?koppel=' + r.code, 'koppelcode + link');
const code1 = r.code;
gelijk((await q('select count(*)::int n from prive.koppelcodes where hash = $1', [code1])).at(0).n, 0, 'koppelcode niet leesbaar opgeslagen');
r = await app('taal', { actie: 'koppel', code: code1 }); ok(!r.ok, 'rekencode werkt niet in de taal-app');
r = await app('rekenen', { actie: 'koppel', code: code1.toLowerCase() });
ok(r.ok && r.id === kA.id && r.naam === 'Mila' && r.klas === 'groep 5' && r.code.startsWith('gz_') && r.toegang.ok, 'kind gekoppeld');
const tok = r.code;
gelijk(r.steun, { lezen: false, rekenen: false, spreken: false }, 'koppelen: dyslexie- en dyscalculiemodus en hardop spreken (Engels) staan standaard uit');
{ // dyslexie- en dyscalculiemodus: de ouder zet ze zelf aan (alleen eigen kind), de app krijgt de stand mee bij opslaan
  await als(A, 'update public.kinderen set leessteun = true, rekensteun = true, spreken = true where id = $1', [kA.id]);
  await als(A, 'update public.kinderen set leessteun = true where id = $1', [kB.id]);   // kind van een ander: RLS laat niets door
  gelijk((await q('select leessteun from public.kinderen where id = $1', [kB.id]))[0].leessteun, false, 'steun: ouder kan kind van een ander niet wijzigen');
  const x = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok });
  gelijk(x.steun, { lezen: true, rekenen: true, spreken: true }, 'steun: app krijgt de stand van de ouder mee (ook hardop spreken)');
  ok(await mislukt(() => als(A, 'update public.kinderen set ouder_id = ouder_id where id = $1', [kA.id])), 'steun: alleen de steunvelden zijn extra te wijzigen');
  await als(A, 'update public.kinderen set leessteun = false, rekensteun = false, spreken = false where id = $1', [kA.id]); }
gelijk((await q('select count(*)::int n from public.apparaten where token_hash = $1', [tok]))[0].n, 0, 'token niet leesbaar opgeslagen');
r = await app('rekenen', { actie: 'koppel', code: code1 }); ok(!r.ok, 'koppelcode is maar één keer bruikbaar');
gelijk((await als(A, 'select id, omschrijving from public.apparaten'))[0].omschrijving, 'Rekenen op Niveau', 'ouder ziet eigen apparaat');
ok(await mislukt(() => als(A, 'select token_hash from public.apparaten')), 'token_hash niet op te vragen');
r = await app('rekenen', { actie: 'koppel', code: code1 }, '10.0.0.1', 'https://kwaadaardig.example'); gelijk(r.http, 403, 'app: vreemde website geweigerd');
r = await app('schaak', { actie: 'koppel', code: code1 }); ok(!r.ok, 'onbekende app');
{ // hooguit MAX_APPARATEN apparaten per kind per programma
  const codes = [];
  for (let i = 0; i < 3; i++) { const c = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'rekenen' }); ok(c.ok, 'koppelcode ' + (i + 2)); codes.push(c.code); }
  ok((await app('rekenen', { actie: 'koppel', code: codes[0] }, '10.0.1.1')).ok, '2e apparaat gekoppeld');
  ok((await app('rekenen', { actie: 'koppel', code: codes[1] }, '10.0.1.2')).ok, '3e apparaat gekoppeld');
  const vier = await app('rekenen', { actie: 'koppel', code: codes[2] }, '10.0.1.3'); gelijk(vier.http, 409, '4e apparaat geweigerd');
  gelijk((await q("select count(*)::int n from prive.koppelcodes where gebruikt is null and kind_id = $1", [kA.id])).at(0).n >= 1, true, 'geweigerde code blijft ongebruikt');
  r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'rekenen' }); gelijk(r.http, 409, 'geen nieuwe koppelcode bij 3 apparaten');
  await q("delete from public.apparaten where kind_id = $1 and id <> (select id from public.apparaten where kind_id = $1 order by aangemaakt limit 1)", [kA.id]);   // de extra apparaten weer weg (ouder ontkoppelt)
  r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'rekenen' }); ok(r.ok, 'na ontkoppelen weer een koppelcode');
}

// sync2: eerste keer zonder staat → server vraagt de staat
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, events: [] }); ok(r.ok && r.vraagStaat, 'server vraagt staat');
const staat1 = { id: kA.id, naam: 'Hacker', klas: 'klas 6 vwo', niv: 5, tijd: 300, upd: 1000, code: tok, srv: 'x', ld: { a: { u: 5, b: 50 } }, ver: 2 };
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: staat1, events: [{ eid: 'e1', t: 'item', tijd: 1 }, { eid: 'e2', t: 'toets', tijd: 2 }] });
ok(r.ok && r.toegang.ok, 'sync2 opgeslagen');
gelijk(r.verwerkt, ['e1', 'e2'], 'events verwerkt');
let v = (await q('select staat from public.voortgang where kind_id = $1', [kA.id]))[0].staat;
gelijk([v.naam, v.klas, v.code, v.srv, v.niv], [undefined, 'groep 5', undefined, undefined, 5], 'groep van de ouder, geen naam en geen token in de staat');
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: { niv: 4, tijd: 200, upd: 900, ld: { a: { u: 3, b: 20 }, b: { u: 1, b: 10 } }, ver: 2 }, events: [{ eid: 'e1', t: 'item', tijd: 1 }] });
v = (await q('select staat from public.voortgang where kind_id = $1', [kA.id]))[0].staat;
gelijk([v.niv, v.tijd, v.ld.a.b, v.ld.b.b, v.upd], [5, 300, 50, 10, 1000], 'samenvoegen: nieuwste wint, oefentijd max, leerdoelen per u');
ok(r.staat && r.staat.ld.a.b === 50, 'apparaat met oudere staat krijgt de samengevoegde terug');
ok(r.staat && r.staat.naam === 'Mila', 'de app krijgt de bijnaam van de ouder mee in het antwoord (niet bewaard in de staat)');
{
  // de ouder past de groep aan: het apparaat met de oude groep krijgt de nieuwe terug, ook als verder alles gelijk is
  const vo = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  const gelijkStaat = Object.assign({}, vo, { klas: 'groep 3' }); delete gelijkStaat.id;
  const rg = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: gelijkStaat, events: [] });
  ok(rg.ok && rg.klas === 'groep 5' && rg.staat && rg.staat.klas === 'groep 5', 'oude groep op het apparaat: de app krijgt de groep van de ouder terug');
  const rz = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, events: [] });
  ok(rz.ok && rz.klas === 'groep 5', 'ook zonder staat in het verzoek gaat de groep mee in het antwoord');
}
{
  // keuring 16 R6-3: een staat die precies gelijk is aan die van de server (met id en upd) krijgt niets terug;
  // alleen een andere groep op het apparaat is dan de reden om de staat terug te sturen
  const vo = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  const zelfde = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: Object.assign({}, vo), events: [] });
  ok(zelfde.ok && zelfde.staat === null, 'staat precies gelijk aan die van de server, zelfde groep: geen staat terug');
  const anders = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: Object.assign({}, vo, { klas: 'groep 3' }), events: [] });
  ok(anders.ok && anders.staat && anders.staat.klas === 'groep 5', 'staat gelijk behalve de groep: de app krijgt de staat met de groep van de ouder terug');
}
// ---------- Instaptoets opnieuw toestaan door de ouder (Sander 28-12, privacy 19) ----------
{ const { instapWacht } = await import('../supabase/functions/_shared/regels.js');
  const vo = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  const tl = Date.now() - 3 * 864e5;
  if (!vo.plaatsing) gelijk((await ouder('tA', { actie: 'instap_vrij', kind: kA.id, app: 'rekenen' })).http, 409, 'instap_vrij: zonder instaptoets is er niets toe te staan');
  // de app stuurt een plaatsing van 3 dagen geleden en probeert zelf instapVrij te zetten: dat haalt de server weg
  let x = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: Object.assign({}, vo, { plaatsing: { niv: 5, tijd: tl }, instapVrij: Date.now(), upd: (+vo.upd || 0) + 10 }), events: [] });
  let st = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  ok(x.ok && st.instapVrij === undefined, 'instapVrij: een app kan hem niet zelf zetten (alleen de server)');
  ok(instapWacht(st, Date.now()) === tl + 30 * 864e5, 'instapWacht: na een instaptoets 30 dagen wachten');
  gelijk((await ouder('tA', { actie: 'instap_vrij', kind: kA.id, app: 'mars' })).http, 404, 'instap_vrij: onbekend vak geweigerd');
  gelijk((await ouder('tB', { actie: 'instap_vrij', kind: kA.id, app: 'rekenen' })).http, 404, 'instap_vrij: niet bij het kind van een ander');
  x = await ouder('tA', { actie: 'instap_vrij', kind: kA.id, app: 'rekenen' });
  st = (await q("select staat, upd from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0];
  ok(x.ok && st.staat.instapVrij > tl && instapWacht(st.staat, Date.now()) === 0 && +st.upd === Math.floor(+st.staat.upd), 'instap_vrij: één veld met het tijdstip, upd blijft gelijk');
  const lg = (await q("select details from public.logboek where soort = 'instap_vrij' order by tijd desc limit 1"))[0].details;
  gelijk(Object.keys(typeof lg === 'string' ? JSON.parse(lg) : lg).sort(), ['app', 'kind'], 'instap_vrij: in het logboek alleen kind en vak');
  // de app synct (zonder instapVrij): de toestemming blijft en gaat mee terug naar het apparaat
  x = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: Object.assign({}, st.staat, { instapVrij: undefined, upd: +st.staat.upd + 10 }), events: [] });
  st = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  ok(st.instapVrij && x.staat && x.staat.instapVrij === st.instapVrij, 'instapVrij: blijft bij het samenvoegen en gaat terug naar de app');
  const w = await ouder('tA', { actie: 'weekoverzicht' }); const wa = w.kinderen.find(k => k.id === kA.id).apps.find(a => a.app === 'rekenen');
  ok(wa && wa.instapVrij === true && wa.instapWacht === 0, 'weekoverzicht: het portaal ziet dat de instaptoets is toegestaan');
  // andere vakken bewaren de laatste toets anders: Verkeer/Typen/BL in instap.t (soms een datum), Topo per kaart in start
  const { laatsteInstap } = await import('../supabase/functions/_shared/regels.js');
  ok(laatsteInstap({ instap: { t: tl } }).t === tl && laatsteInstap({ instap: { t: new Date(tl).toISOString() } }).t === tl, 'laatsteInstap: instap.t als getal of datum');
  ok(laatsteInstap({ start: { nl: { tijd: tl - 5, omhoog: false }, eu: { tijd: tl, omhoog: true } } }).omhoog === true && instapWacht({ start: { nl: { tijd: tl } } }, Date.now()) === tl + 30 * 864e5, 'laatsteInstap: Topo per kaart, de nieuwste telt');
  ok(laatsteInstap({ start: { nl: { datum: '2026-12-20' } } }).t === Date.parse('2026-12-20'), 'laatsteInstap: oude Topo-plaatsing met alleen een datum');
  ok(laatsteInstap({ instap: { d: '2026-12-21' } }).t === Date.parse('2026-12-21'), 'laatsteInstap: oude BL-uitslag met alleen instap.d');
  ok(laatsteInstap({ instap: { t: '2026-12-22' } }).t === Date.parse('2026-12-22') && laatsteInstap({ instap: { t: tl } }).t === tl, 'laatsteInstap: Verkeer/Typen instap.t als datum of getal');
  ok(laatsteInstap({ plaatsing: { niv: 4, tijd: tl } }).t === tl, 'laatsteInstap: motorvakken plaatsing.tijd');
  ok(instapWacht({ instap: { t: tl }, instapVrij: tl + 1 }, Date.now()) === 0 && instapWacht({}, Date.now()) === 0, 'instapWacht: toestemming na de toets, of nog geen toets: niet wachten');
  // nieuwe instaptoets gemaakt: de toestemming vervalt
  x = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: Object.assign({}, st, { instapVrij: undefined, plaatsing: { niv: 5, tijd: Date.now() + 1000 }, upd: +st.upd + 10 }), events: [] });
  st = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  ok(st.instapVrij === undefined && instapWacht(st, Date.now()) > Date.now(), 'instapVrij: vervalt met de volgende instaptoets, daarna weer een maand');
}

{
  // namen die al op de server stonden: weg na de eerstvolgende sync, ook bij samenvoegen
  await q("update public.voortgang set staat = staat || '{\"naam\":\"Mila\",\"diplomas\":{\"A\":{\"naam\":\"Mila\",\"wpm\":20}},\"profiel\":{\"bijnaam\":\"Mila\"}}'::jsonb where kind_id = $1 and app = 'rekenen'", [kA.id]);
  const vo = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: { niv: vo.niv, upd: (+vo.upd || 0) + 1 }, events: [] });
  const vn = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  ok(!JSON.stringify(vn).includes('Mila') && vn.diplomas.A.wpm === 20, 'oude namen in de opgeslagen staat verdwijnen bij de volgende sync');
  // oud gedeeld apparaatnummer (vóór 26-12) bij de sync per kind omgezet, vóór het samenvoegen; tijd blijft, niets dubbel
  const bewaarSl = deps.cfg.emailSleutel; deps.cfg.emailSleutel = 'testsleutel-tpa';
  const tpa = { k3x9q2ab: { '2026-12-20': 600 } }; for (let i = 0; i < 6; i++) tpa['oud' + i + 'wxyz'] = { '2026-12-20': 10 };
  let vt0 = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: { niv: vt0.niv, upd: (+vt0.upd || 0) + 1, tpa }, events: [] });   /* eerste keer: server zet om */
  vt0 = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: { niv: vt0.niv, upd: (+vt0.upd || 0) + 1, tpa: Object.assign({}, tpa, { pnieuw123: { '2026-12-20': 300 } }) }, events: [] });
  const vt = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat.tpa, vks = Object.keys(vt);
  const voK = 'o' + (await hmac('testsleutel-tpa', 'tpa:k3x9q2ab|' + kA.id)).slice(0, 8);
  ok(vks.length === 8 && vks.every(x => /^(p[a-z0-9]{8}|o[0-9a-f]{8})$/.test(x)) && vt[voK]['2026-12-20'] === 600 && vks.reduce((t, x) => t + vt[x]['2026-12-20'], 0) === 960,
    'sync: oude apparaatnummers per kind omgezet vóór het samenvoegen (ook bij 7 oude), alle tijd blijft, niets dubbel: ' + JSON.stringify(vt));
  { /* opgeslagen staat nog met oude nummers (vóór het omzetscript): ook die wordt omgezet vóór het samenvoegen */
    await q("update public.voortgang set staat = jsonb_set(staat, '{tpa}', $2::jsonb) where kind_id = $1 and app = 'rekenen'", [kA.id, JSON.stringify(tpa)]);
    const v1 = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
    await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: { niv: v1.niv, upd: (+v1.upd || 0) + 1, tpa: Object.assign({}, tpa, { pnieuw123: { '2026-12-20': 300 } }) }, events: [] });
    const v2 = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat.tpa, k2 = Object.keys(v2);
    ok(k2.length === 8 && k2.every(x => /^(p[a-z0-9]{8}|o[0-9a-f]{8})$/.test(x)) && k2.reduce((t, x) => t + v2[x]['2026-12-20'], 0) === 960, 'sync: ook de opgeslagen staat met oude nummers wordt eerst omgezet: ' + JSON.stringify(v2));
  }
  deps.cfg.emailSleutel = bewaarSl;
  // en de migratie maakt alles wat er al stond in één keer schoon
  await q("update public.voortgang set staat = staat || '{\"diplomas\":{\"A\":{\"naam\":\"Mila\",\"wpm\":20}}}'::jsonb where kind_id = $1 and app = 'rekenen'", [kA.id]);
  await q("insert into public.leer_events(kind_id, app, eid, data, tijd) values ($1, 'rekenen', 'oud-gv1', $2, now() - interval '10 days')", [kA.id, JSON.stringify({ t: 'fout', gegeven: 'ik heet Lisa de Vries', juist: '12' })]);   // GV3-07: kwam binnen tussen migratie en uitrol
  await q('select prive.opruimen()');
  { const o1 = (await q("select data from public.leer_events where eid = 'oud-gv1'"))[0].data;
    await q("insert into public.leer_events(kind_id, app, eid, data, tijd) values ($1, 'rekenen', 'oud-gv2', $2, now() - interval '10 days')", [kA.id, JSON.stringify({ t: 'fout', gegeven: 'ik heet Sanne', juist: '12' })]);
    await q('select prive.opruimen()'); const o2 = (await q("select data from public.leer_events where eid = 'oud-gv2'"))[0].data;
    ok(o1.gegeven === '[eigen antwoord, 21 tekens]' && o2.gegeven === 'ik heet Sanne', 'de eerste nacht schoont nog één keer alles (ook een oud event), daarna alleen de laatste 2 dagen (GV3-07): ' + JSON.stringify([o1.gegeven, o2.gegeven]));
    await q("delete from public.leer_events where eid in ('oud-gv1', 'oud-gv2')"); }
  const vm = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  ok(!JSON.stringify(vm).includes('Mila') && vm.diplomas.A.wpm === 20, 'nachtelijke opruiming (prive.namen_wissen) wist bestaande namen en laat de rest staan');
  // getypte tekst die al op de server stond (keuring 16 GV-06): de nachtelijke opruiming maakt hem schoon, net als de server
  await q("update public.voortgang set staat = staat || '{\"fb\":{\"k1\":{\"vorm\":\"open\",\"gegeven\":\"ik heet Lisa de Vries, Dorpsstraat 12\",\"juist\":\"12\"},\"k2\":{\"vorm\":\"open\",\"gegeven\":\"125\",\"juist\":\"12,5\"},\"k3\":{\"vorm\":\"mc\",\"gegeven\":\"De Rijn\"},\"k4\":{\"vorm\":\"open\",\"gegeven\":\"Lisa\",\"juist\":\"12\"},\"k5\":{\"vorm\":\"open\",\"gegeven\":\"hont\",\"juist\":\"hond\"}}}'::jsonb where kind_id = $1 and app = 'rekenen'", [kA.id]);
  await q('select prive.opruimen()');
  const vg = (await q("select staat from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].staat;
  ok(!/Lisa|Dorpsstraat/.test(JSON.stringify(vg)) && vg.fb.k2.gegeven === '125' && vg.fb.k3.gegeven === '[eigen antwoord, 7 tekens]' && vg.fb.k4.gegeven === '[eigen antwoord, 4 tekens]' && vg.fb.k5.gegeven === 'hont' && vg.diplomas.A.wpm === 20, 'nachtelijke opruiming wist bestaande getypte tekst (ook een oude keuzetekst), laat getal en de rest staan: ' + JSON.stringify(vg.fb));
  // database en server: precies dezelfde witte lijst, ook bij de aanvallen uit de keuringen GV en GV2 (24-12)
  const gevallen = GEGEVEN_GEVALLEN.map(x => [x[0], (x[2] != null ? x[2] : '7')]).concat(['', '  12   ', 'zin 4', 'Zoë', 'Jan-Willem', '😀😀', 'x'.repeat(90), 'zin 3: [eigen antwoord, 13 tekens]', '[weggelaten]', 'zin 12: 3 x 4 = 12'].map(g => [g, '7']), [['Zoë', 'Zoe'], ['Jan-Willem', 'Jan-Willem'], ['Ëlla', 'ella'], ['ÉCOLE', 'école'], ['Straße', 'Strasse'], ['hond', ['hond', 'kat']], ['vijf', 5]]);
  const anders = [];
  for (const [g, j] of gevallen) { const db = (await q("select prive.gegeven_veilig($1, prive.gegeven_juist($2::jsonb)) r", [g, JSON.stringify(j)]))[0].r; const js = gegevenSchoon(g, j); if (db !== js) anders.push([g, j, db, js]); }
  ok(!anders.length, 'database en server maken getypte tekst op dezelfde manier schoon (' + gevallen.length + ' gevallen) ' + JSON.stringify(anders));
  const jsonGevallen = [['A', 'C'], [1, 3, 2], ['Lisa', 'de Vries'], { naam: 'x' }, 7, true, null];
  const andersJ = [];
  for (const v of jsonGevallen.concat(['Lisa', 'hond'])) { const db = (await q("select prive.gegeven_schoon(jsonb_build_object('gegeven', $1::jsonb, 'juist', 'hond')) -> 'gegeven' r", [JSON.stringify(v)]))[0].r; const js = schoonEvent({ gegeven: v, juist: 'hond' }).gegeven; if (JSON.stringify(db) !== JSON.stringify(js === undefined ? null : js)) andersJ.push([v, db, js]); }
  ok(!andersJ.length, 'ook een rijtje of een object onder gegeven: database = server ' + JSON.stringify(andersJ));
  // dieper dan 12 lagen: weg, op de server en in de database
  let diep = { gegeven: 'Lisa de Vries diep' }; for (let i = 0; i < 14; i++) diep = { a: diep };
  const dbDiep = (await q('select prive.gegeven_schoon($1::jsonb) r', [JSON.stringify(diep)]))[0].r;
  ok(!JSON.stringify(dbDiep).includes('Lisa') && !JSON.stringify(schoonEvent(JSON.parse(JSON.stringify(diep)))).includes('Lisa'), 'diep genest: de tekst gaat weg (database en server)');
  // de migratie maskeert alleen: alle andere velden (goed/fout, leerdoel, tijd, sterren, scores) blijven precies gelijk
  const voor = { niv: 4, sterren: { a: 3 }, fb: { k1: { ld: 'G1.afronden', vorm: 'mc', gegeven: 'ik heet Lisa de Vries', juist: '12', rij: 2, nodig: 3, zf: true, dueT: 123 } },
    toetsen: [{ score: 7, antw: [{ goed: false, gegeven: 'mijn moeder slaat me', tijd: 5 }] }], diplomas: { A: { wpm: 20 } } };
  const na = (await q('select prive.gegeven_schoon($1::jsonb) r', [JSON.stringify(voor)]))[0].r;
  const zonder = o => JSON.stringify(o, (k, v) => k === 'gegeven' ? undefined : (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v));
  ok(zonder(na) === zonder(voor) && !/Lisa|moeder/.test(JSON.stringify(na)), 'migratie: alleen de getypte tekst verandert, voortgang, sterren en scores niet');
  const ev0 = { t: 'fout', goed: false, leerdoel: 'G1.afronden', type: 'Meerkeuze', gegeven: 'De Rijn', sec: 12 };
  const ev1 = (await q('select prive.gegeven_schoon($1::jsonb) r', [JSON.stringify(ev0)]))[0].r;
  ok(zonder(ev1) === zonder(ev0) && ev1.gegeven === '[eigen antwoord, 7 tekens]', 'event zonder vorm: alleen gegeven wordt een plek, het event blijft bestaan');
}
gelijk((await q('select count(*)::int n from public.leer_events'))[0].n, 2, 'dubbel event niet opnieuw opgeslagen');
// Slimme Start meten (privacy 19): geen tijdstip, ook niet verstopt in de eid of de kolom tijd
{ const eid = Date.now().toString(36) + 'ab12';
  r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, events: [{ eid, t: 'slim', vak: 'rekenen', deel: 'nieuw', min: 10, tijd: Date.now() }] });
  ok(r.ok && r.verwerkt.includes(eid), 'slim-event: de app krijgt zijn eigen eid terug als verwerkt');
  const rij = (await q("select eid, data, to_char(tijd at time zone 'UTC', 'HH24:MI:SS') t from public.leer_events where data->>'t' = 'slim'"));
  gelijk(rij.length, 1, 'slim-event: één rij bewaard');
  ok(rij[0].eid !== eid && /^s[0-9a-f]{24}$/.test(rij[0].eid), 'slim-event: de sleutel is een hash, niet de eid van de app (daarin zit het tijdstip)');
  gelijk(Object.keys(rij[0].data).sort(), ['deel', 'min', 't', 'vak'], 'slim-event: data zonder eid of tijd');
  ok(rij[0].t === '00:00:00' || (await q("select date_trunc('day', tijd) = tijd as d from public.leer_events where data->>'t' = 'slim'"))[0].d, 'slim-event: tijd is alleen de dag');
  await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, events: [{ eid, t: 'slim', vak: 'rekenen', deel: 'nieuw', min: 10 }] });
  gelijk((await q("select count(*)::int n from public.leer_events where data->>'t' = 'slim'"))[0].n, 1, 'slim-event: dubbel versturen geeft geen tweede rij');
  await q("delete from public.leer_events where data->>'t' = 'slim'"); }

// leerlingdossier: elk vak stuurt een kleine samenvatting met alleen getallen mee; de app kan alle vakken opvragen
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, vak: { n: 5, p: 42.4, d: [50, 40, '30', 999], h: 3, od: 12, naam: 'Mila', x: { lt: 1500, gs: '4', naam: 'Mila', Gs: 3, tekst: 'hoi', l: { a: 1 } } } });
ok(r.ok, 'sync2 met vak-samenvatting');
{ const vk = (await q("select vak from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].vak; gelijk(['n', 'p', 'd', 'h', 'od'].map(k => vk[k]).concat(Object.keys(vk).length), [5, 42, [50, 40, 30, 100], 3, 12, 6], 'vak-samenvatting: alleen getallen, naam en rest vallen weg');
  gelijk(vk.x, { gs: 4, lt: 999 }, 'vak-eigen kolommen x: alleen korte sleutels met gehele getallen 0-999'); }
{ const kw = await q("select app, n, p, extract(isodow from week)::int dow from public.kind_week where kind_id = $1", [kA.id]);
  gelijk(kw.map(r => [r.app, r.n, r.p, r.dow]), [['rekenen', 5, 42, 1]], 'kind_week: stand van deze week (maandag) uit de vak-samenvatting'); }
await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, vak: { n: 6, p: 3 } });
gelijk((await q("select n, p from public.kind_week where kind_id = $1", [kA.id])).map(r => [r.n, r.p]), [[6, 3]], 'kind_week: een tweede sync in dezelfde week werkt de rij bij');
await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, vak: { n: 5, p: 42, d: [50, 40, 30, 100], h: 3, od: 12 } });   // terug naar de stand van hierboven
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, vak: { n: 15, p: 10 } });
gelijk((await q("select vak->>'n' n from public.voortgang where kind_id = $1 and app = 'rekenen'", [kA.id]))[0].n, '5', 'onmogelijk niveau: oude samenvatting blijft');
r = await app('rekenen', { actie: 'dossier', id: kA.id, code: tok });
ok(r.ok && r.vakken.rekenen && r.vakken.rekenen.n === 5 && r.vakken.rekenen.p === 42 && r.vakken.rekenen.t > 0 && !JSON.stringify(r).includes('Mila'), 'dossier: alle vakken van het kind, zonder naam');
gelijk((await app('taal', { actie: 'dossier', id: kA.id, code: 'gz_fout' })).http, 401, 'dossier met verkeerd token: 401');
// Resultaten en ouderplan (Sander 1-1-2027): niveau bij de instaptoets, foutenanalyse, beter of slechter, Slimme Start
{ const d = n => new Date(Date.now() - n * 864e5).toISOString(), zet = (eid, data, dagen) => q('insert into public.leer_events(kind_id, app, eid, data, tijd) values ($1, $2, $3, $4, $5)', [kA.id, 'rekenen', eid, JSON.stringify(data), d(dagen)]);
  await zet('r-in', { t: 'toets', soort: 'Instaptoets', niveau: 4, geslaagd: true }, 60);
  await zet('r-ts', { t: 'toets', soort: 'Niveautoets', naar: 5, geslaagd: true }, 3);
  for (let i = 0; i < 20; i++) await zet('r-a' + i, { t: 'item', ld: 'x', goed: i < 10, sec: 20 }, 20);
  for (let i = 0; i < 20; i++) await zet('r-b' + i, { t: 'item', ld: 'x', goed: i < 18, sec: 20 }, 2);
  await zet('r-f1', { t: 'fout', domein: 'G', type: 'Zelf doen', misc: 'Tellers en noemers optellen', zeker: true, rekenmachine: true, gegeven: 'Pinguin123' }, 5);
  await zet('r-f2', { t: 'fout', domein: 'G', type: 'Zelf doen', misc: 'Overige denkfout', zeker: false, gegeven: '7' }, 4);
  await zet('r-f3', { t: 'fout', domein: 'x<', type: '<b>Koppel</b>', fouttype: 'Misconceptie: Langste getal is grootst', zeker: false }, 40);
  await q("insert into public.leer_events(kind_id, app, eid, data, tijd) values ($1,'rekenen','s1',$2,$3),($1,'rekenen','s2',$4,$3),($1,'rekenen','s3',$2,$5)",
    [kA.id, JSON.stringify({ t: 'slim', vak: 'rekenen', deel: 'nieuw', min: 10 }), d(1), JSON.stringify({ t: 'slim', vak: 'taal', deel: 'herhaal', min: 10 }), d(12)]);
  r = await ouder('tA', { actie: 'resultaten' });
  const kr = r.ok && r.kinderen.find(k => k.id === kA.id), ra = kr && kr.apps.find(a => a.app === 'rekenen');
  ok(ra && ra.start === 4 && ra.dossier && ra.dossier.p === 42 && Array.isArray(ra.dossier.d), 'resultaten: niveau bij de instaptoets (ook ouder dan 30 dagen) en de stand uit het dossier');
  gelijk(ra && ra.groei, { van: 50, naar: 90 }, 'resultaten: % goed eerste 15 dagen tegenover de laatste 15');
  gelijk(ra && ra.gehaald, [5], 'resultaten: gehaalde niveautoets, zonder de instaptoets');
  gelijk(ra && [ra.fouten.n, ra.fouten.zeker, ra.fouten.twijfel, ra.fouten.rm], [2, 1, 1, 1], 'resultaten: alleen fouten van de laatste 30 dagen, zeker/twijfel/rekenmachine');
  gelijk(ra && [ra.fouten.type, ra.fouten.domein, ra.fouten.denk], [[['Zelf doen', 2]], [['G', 2]], [['Tellers en noemers optellen', 1]]], 'resultaten: fouten per soort vraag en domein; "Overige denkfout" telt niet als denkfout');
  ok(!JSON.stringify(r).includes('Pinguin123') && !JSON.stringify(r).includes('"ld"'), 'resultaten: geen getypte antwoorden of leerdoel-codes naar het portaal');
  gelijk(kr && [kr.slim.totaal, kr.slim.week, ra.slim.totaal, ra.slim.week, (kr.apps.find(a => a.app === 'taal') || {}).slim], [2, 1, 2, 1, undefined], 'resultaten: Slimme Start = dagen met een nieuw-blok; blokken per vak');
  gelijk((await ouder('tB', { actie: 'resultaten' })).kinderen.some(k => k.id === kA.id), false, 'resultaten: een andere ouder ziet dit kind niet');
  await q("delete from public.leer_events where eid like 'r-%' or eid in ('s1','s2','s3')"); }
// Resultaten bij een gezin dat veel oefent (Sanders gezin, 1-1-2027: de kaart bleef leeg): 20.000 events in 30 dagen
{ await q(`insert into public.leer_events(kind_id, app, eid, data, tijd) select $1, 'rekenen', 'bulk' || i,
    jsonb_build_object('t', case when i % 7 = 0 then 'fout' else 'item' end, 'goed', i % 3 > 0, 'sec', 20, 'ld', 'G5.x', 'vt', repeat('x', 120), 'type', 'Zelf doen', 'domein', 'G', 'gegeven', 'Pinguin123'),
    now() - (i % 30) * interval '1 day' - (i % 24) * interval '1 hour' from generate_series(1, 20000) i`, [kA.id]);
  const t0 = performance.now(); r = await ouder('tA', { actie: 'resultaten' }); const ms = performance.now() - t0;
  const ra = r.ok && r.kinderen.find(k => k.id === kA.id).apps.find(a => a.app === 'rekenen');
  ok(ra && ra.fouten.n > 2000 && ra.opgaven30 > 15000 && !JSON.stringify(r).includes('Pinguin123'), 'resultaten met 20.000 events: klopt en zonder antwoorden');
  console.log('  (resultaten met 20.000 events: ' + Math.round(ms) + ' ms)');
  { const w = ra.weken.filter(x => x.opg); ok(w.length >= 4 && w.reduce((t, x) => t + x.opg, 0) > 15000 && w.every(x => /^\d{4}-\d{2}-\d{2}$/.test(x.w) && x.goed <= x.opg), 'resultaten: opgaven en goed per week uit leer_events'); }
  await q("delete from public.leer_events where eid like 'bulk%'"); }
gelijk((await app('rekenen', { actie: 'dossier', id: kB.id, code: tok })).http, 401, 'dossier van ander kind: 401');
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: 'gz_fout', staat: staat1 }); gelijk(r.http, 401, 'verkeerd token: 401');
r = await app('rekenen', { actie: 'sync2', id: kB.id, code: tok, staat: staat1 }); gelijk(r.http, 401, 'token van ander kind: 401');
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, staat: { groot: 'x'.repeat(1_600_000) } }); ok(!r.ok, 'te grote staat geweigerd');
const vAls = await als(A, 'select app, staat->>\'niv\' niv from public.voortgang'); gelijk(vAls, [{ app: 'rekenen', niv: '5' }], 'ouder ziet voortgang eigen kind');
gelijk(await als(B, 'select * from public.voortgang'), [], 'B ziet voortgang van A niet');

// twijfelvragen: slechte opgavesjablonen en vragen die door twee kinderen gemeld zijn, worden niet meer aangeboden
for (let i = 0; i < 40; i++) await q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [kA.id, 'rekenen', 'it' + i, JSON.stringify({ t: 'item', sj: 'X1.slecht|mc', goed: i < 3, sec: 20, sterk: i % 2 === 0 })]);
for (let i = 0; i < 40; i++) await q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [kA.id, 'rekenen', 'ig' + i, JSON.stringify({ t: 'item', sj: 'X1.goed|mc', goed: i % 3 > 0, sec: 20, sterk: false })]);
const meld = (kind, eid, vc) => q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [kind, 'rekenen', eid, JSON.stringify({ t: 'melding', vc, sj: 'X1.goed|mc', reden: 'antwoord', vraag: 'Hoeveel is 2 + 2?' })]);
await meld(kA.id, 'm1', 'vq:twee'); await meld(kB.id, 'm2', 'vq:twee'); await meld(kA.id, 'm3', 'vq:een'); await meld(kA.id, 'm4', 'vq:een');
r = await app('rekenen', { actie: 'sjablonen', id: kA.id, code: 'gz_fout' }); gelijk(r.http, 401, 'sjablonen: alleen voor gekoppelde apparaten');
r = await app('rekenen', { actie: 'sjablonen', id: kA.id, code: tok });
ok(r.ok && r.blok.includes('X1.slecht|mc') && !r.blok.includes('X1.goed|mc'), 'sjabloon met bijna iedereen fout staat uit');
ok(r.blok.includes('vq:twee') && !r.blok.includes('vq:een'), 'vraag uit na meldingen van twee kinderen, niet na twee meldingen van één kind');
ok(!JSON.stringify(r).includes(kA.id), 'geen kind-id in de lijst');
await q("delete from public.leer_events where eid like 'it%' or eid like 'ig%' or eid like 'm_'");

// taal-app apart
r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'taal' });
r = await app('taal', { actie: 'koppel', code: r.code }, '10.0.0.1', 'https://taal-op-niveau.nl'); ok(r.ok && r.link === undefined, 'taal-app gekoppeld');
const tokTaal = r.code;
r = await app('taal', { actie: 'sync2', id: kA.id, code: tokTaal, staat: { niv: 2, upd: 5 } }, '10.0.0.1', 'https://taal-op-niveau.nl'); ok(r.ok, 'taal sync');
gelijk((await q('select count(*)::int n from public.voortgang where kind_id = $1', [kA.id]))[0].n, 2, 'rekenen en taal apart opgeslagen');

// ---------- Woordjes op Niveau als extra bij Rekenen + Taal ----------
r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'woordjes' }); gelijk(r.http, 402, 'combi zonder extra: geen koppelcode voor Woordjes');
r = await ouder('tA', { actie: 'extra', module: 'schaak', aan: true }); ok(!r.ok, 'onbekende module geweigerd');
r = await ouder('tA', { actie: 'extra', module: '__proto__', aan: true }); ok(!r.ok, 'module __proto__ geweigerd');
r = await ouder('tA', { actie: 'extra', module: 'woordjes', aan: true });
ok(r.ok && r.prijs === '7.45', 'Woordjes erbij: nieuwe prijs €7,45 (kreeg ' + r.prijs + ')');
gelijk([M.abonnementen[(await abVan(A)).mollie_abonnement].amount.value, (await abVan(A)).extra], ['7.45', ['woordjes']], 'Woordjes erbij: incasso en abonnement bijgewerkt');
r = await ouder('tA', { actie: 'extra', module: 'woordjes', aan: true }); ok(r.ok && r.prijs === '7.45', 'nog eens aanzetten: niets verandert');
r = await ouder('tA', { actie: 'status' }); gelijk([r.abonnement.extra, r.prijzen.extra.woordjes.maand], [['woordjes'], '1.50'], 'status toont extra en prijs');
r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'woordjes' });
ok(r.ok && r.link === 'https://groefsema1984.github.io/WoordjesopNiveau/?koppel=' + r.code, 'koppelcode + link voor Woordjes');
r = await app('rekenen', { actie: 'koppel', code: r.code }); ok(!r.ok && r.fout.includes('Deze code is voor Woordjes op Niveau'), 'woordjescode werkt niet in de rekenapp en de app zegt waarom (' + r.fout + ')');
r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'woordjes' });
r = await app('woordjes', { actie: 'koppel', code: r.code }, '10.0.0.1', 'https://groefsema1984.github.io'); ok(r.ok && r.toegang.ok, 'woordjes-app gekoppeld');
const tokW = r.code;
gelijk((await als(A, "select omschrijving from public.apparaten where omschrijving = 'Woordjes op Niveau'")).length, 1, 'ouder ziet het Woordjes-apparaat');
r = await app('woordjes', { actie: 'sync2', id: kA.id, code: tokW, staat: { v: 1, upd: 7, lijsten: { l1: { u: 7, naam: 'Kapitel 3', taal: 'de', woorden: [{ id: 'w1', vreemd: 'der Hund', nl: 'de hond' }] } }, week: { '2026-W49': { aantal: 12, goed: 10 } }, proef: [{ eid: 'p1', cijfer: 8.9 }] } }, '10.0.0.1', 'https://groefsema1984.github.io');
ok(r.ok && r.toegang.ok, 'woordjes sync');
gelijk((await q("select staat->'lijsten'->'l1'->>'naam' naam from public.voortgang where kind_id = $1 and app = 'woordjes'", [kA.id]))[0].naam, 'Kapitel 3', 'woordenlijst opgeslagen in de voortgang');
// foto laten lezen
const FOTO = 'iVBORw0KGgo' + 'A'.repeat(200);
LEES.antwoord = { titel: 'Kapitel 3 <b>', paren: [{ vreemd: ' der  Hund, -e ', nl: 'de hond', twijfel: false }, { vreemd: 'die Katze', nl: 'de kat', twijfel: 'ja' }, { vreemd: '', nl: 'leeg' }, { vreemd: 'x'.repeat(500), nl: 'lang' }, null] };
r = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: FOTO, type: 'image/png', taal: 'de' });
ok(r.ok && r.titel === 'Kapitel 3 b' && r.paren.length === 3, 'foto gelezen en antwoord opgeschoond');
gelijk(r.paren.slice(0, 2), [{ vreemd: 'der Hund, -e', nl: 'de hond', twijfel: false }, { vreemd: 'die Katze', nl: 'de kat', twijfel: true }], 'woordparen netjes');
gelijk(r.paren[2].vreemd.length, 120, 'te lang woord ingekort');
gelijk([LEES.laatste.type, LEES.laatste.taal], ['image/png', 'de'], 'foto en taal gaan naar de leesdienst');
LEES.antwoord = { paren: 'geen lijst' }; r = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: FOTO, type: 'image/png', taal: 'de' }); ok(r.ok && r.paren.length === 0 && r.titel === '', 'raar antwoord: lege lijst');
const nVoor = LEES.n;
r = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: 'geen foto!', type: 'image/png', taal: 'de' }); gelijk(r.http, 400, 'ongeldige foto geweigerd');
r = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: FOTO, type: 'image/gif', taal: 'de' }); gelijk(r.http, 400, 'gif geweigerd');
r = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: FOTO, type: 'image/png', taal: 'xx' }); gelijk(r.http, 400, 'onbekende taal geweigerd');
r = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: FOTO, type: 'image/png', taal: 'constructor' }); gelijk(r.http, 400, 'taal constructor geweigerd');
r = await woordjes({ actie: 'lees', id: kA.id, code: 'gz_fout', foto: FOTO, type: 'image/png', taal: 'de' }); gelijk(r.http, 401, 'lezen met verkeerd token: 401');
r = await woordjes({ actie: 'lees', id: kB.id, code: tokW, foto: FOTO, type: 'image/png', taal: 'de' }); gelijk(r.http, 401, 'lezen met token van ander kind: 401');
r = await woordjes({ actie: 'lees', id: kA.id, code: tok, foto: FOTO, type: 'image/png', taal: 'de' }); ok(r.ok || r.http === 402 || r.http === 401, 'rekentoken: hooguit binnen hetzelfde abonnement');
r = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: FOTO, type: 'image/png', taal: 'de' }, 'https://kwaadaardig.example'); gelijk(r.http, 403, 'lezen vanaf vreemde website geweigerd');
r = await woordjes({ actie: 'iets', id: kA.id, code: tokW }); ok(!r.ok, 'onbekende actie');
ok(LEES.n - nVoor <= 1, 'bij foute verzoeken wordt de (betaalde) leesdienst niet aangeroepen');
{ let geremd = false; for (let i = 0; i < LEES_PER_DAG + 2 && !geremd; i++) { const x = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: FOTO, type: 'image/jpeg', taal: 'en' }); if (x.http === 429) geremd = true; }
  ok(geremd, 'hooguit ' + LEES_PER_DAG + ' foto\'s per kind per dag');
  await q("delete from prive.pogingen where sleutel like 'lees:%'"); }
// Woordjes weer uit: prijs terug, app dicht, lijsten blijven bewaard
r = await ouder('tA', { actie: 'extra', module: 'woordjes', aan: false });
ok(r.ok && r.prijs === '5.95' && M.abonnementen[(await abVan(A)).mollie_abonnement].amount.value === '5.95', 'Woordjes uit: weer €5,95');
r = await woordjes({ actie: 'lees', id: kA.id, code: tokW, foto: FOTO, type: 'image/png', taal: 'de' }); gelijk(r.http, 402, 'zonder Woordjes: niet lezen');
r = await app('woordjes', { actie: 'sync2', id: kA.id, code: tokW, staat: { upd: 8 } }, '10.0.0.1', 'https://groefsema1984.github.io'); ok(r.ok && !r.toegang.ok, 'zonder Woordjes: app hoort het');
gelijk((await q("select count(*)::int n from public.voortgang where kind_id = $1 and app = 'woordjes'", [kA.id]))[0].n, 1, 'woordenlijsten blijven bewaard');
// B heeft alleen Taal per jaar: Woordjes erbij = €12 per jaar extra
r = await ouder('tB', { actie: 'extra', module: 'woordjes', aan: true }); ok(r.ok && r.prijs === '41.00', 'Taal per jaar + Woordjes: €41 (kreeg ' + r.prijs + ')');
r = await ouder('tB', { actie: 'extra', module: 'woordjes', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Woordjes weer uit');
// ---------- Engels op Niveau als extra bij Taal ----------
{ const kBe = (await als(B, 'select id from public.kinderen limit 1'))[0];
  r = await ouder('tB', { actie: 'koppelcode', kind: kBe.id, app: 'engels' }); gelijk(r.http, 402, 'Taal zonder Engels: geen koppelcode voor Engels');
  r = await ouder('tB', { actie: 'extra', module: 'engels', aan: true }); ok(r.ok && r.prijs === '39.00', 'Taal per jaar + Engels: €39, staffel (kreeg ' + r.prijs + ')');
  gelijk((await abVan(B)).extra, ['engels'], 'Engels staat in het abonnement');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBe.id, app: 'engels' }); ok(r.ok && r.link.startsWith('https://engelsopniveau.nl?koppel='), 'koppellink naar engelsopniveau.nl');
  const codeE = r.code;
  r = await app('taal', { actie: 'koppel', code: codeE }, '10.0.0.2', 'https://taal-op-niveau.nl'); ok(!r.ok, 'Engels-code werkt niet in de taalapp');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBe.id, app: 'engels' });
  r = await app('engels', { actie: 'koppel', code: r.code }, '10.0.0.2', 'https://engelsopniveau.nl'); ok(r.ok && r.toegang.ok, 'Engels-app gekoppeld');
  const tokE = r.code;
  r = await app('engels', { actie: 'sync2', id: kBe.id, code: tokE, staat: { v: 2, upd: 3, niv: 7, aantal: 40, week: { '2026-W49': 900 } } }, '10.0.0.2', 'https://engelsopniveau.nl'); ok(r.ok && r.toegang.ok, 'Engels sync');
  gelijk((await q("select (staat->>'niv')::int niv from public.voortgang where kind_id = $1 and app = 'engels'", [kBe.id]))[0].niv, 7, 'voortgang Engels opgeslagen');
  r = await app('engels', { actie: 'sync2', id: kBe.id, code: tokE, staat: { upd: 4 } }, '10.0.0.2', 'https://kwaadaardig.example'); gelijk(r.http, 403, 'Engels vanaf vreemde website geweigerd');
  r = await ouder('tB', { actie: 'extra', module: 'engels', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Engels weer uit');
  r = await app('engels', { actie: 'sync2', id: kBe.id, code: tokE, staat: { upd: 5 } }, '10.0.0.2', 'https://engelsopniveau.nl'); ok(r.ok && !r.toegang.ok, 'zonder Engels: app hoort het');
  // weer opruimen, zodat de telling bij het verwijderen van account A verderop klopt
  await q('delete from public.voortgang where kind_id = $1', [kBe.id]); await q('delete from public.apparaten where kind_id = $1', [kBe.id]); }
// ---------- Geschiedenis op Niveau als extra bij Taal (geen eigen server: koppelen en voortgang via Supabase) ----------
{ const kBg = (await als(B, 'select id from public.kinderen limit 1'))[0];
  r = await ouder('tB', { actie: 'koppelcode', kind: kBg.id, app: 'geschiedenis' }); gelijk(r.http, 402, 'Taal zonder Geschiedenis: geen koppelcode voor Geschiedenis');
  r = await ouder('tB', { actie: 'extra', module: 'geschiedenis', aan: true }); ok(r.ok && r.prijs === '58.00', 'Taal per jaar + Geschiedenis: €58 (kreeg ' + r.prijs + ')');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBg.id, app: 'geschiedenis' }); ok(r.ok && r.link.startsWith('https://geschiedenisopniveau.nl?koppel='), 'koppellink naar geschiedenisopniveau.nl');
  r = await app('geschiedenis', { actie: 'koppel', code: r.code }, '10.0.0.2', 'https://geschiedenisopniveau.nl'); ok(r.ok && r.toegang.ok, 'Geschiedenis-app gekoppeld');
  const tokG = r.code;
  r = await app('geschiedenis', { actie: 'sync2', id: kBg.id, code: tokG, staat: { v: 2, upd: 3, niv: 5, aantal: 30, week: { '2026-W49': 600 } }, events: [{ t: 'fout', eid: 'g1', niveau: 5, domein: 'C', leerdoel: 'C.12', opgave: 'x', type: 'mc' }] }, '10.0.0.2', 'https://geschiedenisopniveau.nl'); ok(r.ok && r.toegang.ok, 'Geschiedenis sync');
  gelijk((await q("select (staat->>'niv')::int niv from public.voortgang where kind_id = $1 and app = 'geschiedenis'", [kBg.id]))[0].niv, 5, 'voortgang Geschiedenis opgeslagen');
  r = await ouder('tB', { actie: 'extra', module: 'geschiedenis', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Geschiedenis weer uit');
  r = await app('geschiedenis', { actie: 'sync2', id: kBg.id, code: tokG, staat: { upd: 5 } }, '10.0.0.2', 'https://geschiedenisopniveau.nl'); ok(r.ok && !r.toegang.ok, 'zonder Geschiedenis: app hoort het');
  await q('delete from public.leer_events where kind_id = $1', [kBg.id]); await q('delete from public.voortgang where kind_id = $1', [kBg.id]); await q('delete from public.apparaten where kind_id = $1', [kBg.id]); }
// ---------- Topo op Niveau als extra bij Taal (geen eigen server: koppelen en voortgang via Supabase) ----------
{ const kBt = (await als(B, 'select id from public.kinderen limit 1'))[0];
  r = await ouder('tB', { actie: 'koppelcode', kind: kBt.id, app: 'topo' }); gelijk(r.http, 402, 'Taal zonder Topo: geen koppelcode voor Topo');
  r = await ouder('tB', { actie: 'extra', module: 'topo', aan: true }); ok(r.ok && r.prijs === '39.00', 'Taal per jaar + Topo: €39 met staffel (kreeg ' + r.prijs + ')');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBt.id, app: 'topo' }); ok(r.ok && r.link.startsWith('https://topoopniveau.nl?koppel='), 'koppellink naar topoopniveau.nl');
  r = await app('topo', { actie: 'koppel', code: r.code }, '10.0.0.2', 'https://topoopniveau.nl'); ok(r.ok && r.toegang.ok, 'Topo-app gekoppeld');
  const tokT = r.code;
  r = await app('topo', { actie: 'sync2', id: kBt.id, code: tokT, staat: { v: 1, upd: 3, pt: 120, w: { 'prov:drenthe': { g: 2, f: 0, r: 2 } } }, events: [{ t: 'fout', eid: 't1', niveau: 1, domein: 'nl', leerdoel: 'prov:drenthe', opgave: 'Drenthe', type: 'aan' }] }, '10.0.0.2', 'https://topoopniveau.nl'); ok(r.ok && r.toegang.ok, 'Topo sync');
  gelijk((await q("select (staat->>'pt')::int pt from public.voortgang where kind_id = $1 and app = 'topo'", [kBt.id]))[0].pt, 120, 'voortgang Topo opgeslagen');
  r = await ouder('tB', { actie: 'extra', module: 'topo', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Topo weer uit');
  r = await app('topo', { actie: 'sync2', id: kBt.id, code: tokT, staat: { upd: 5 } }, '10.0.0.2', 'https://topoopniveau.nl'); ok(r.ok && !r.toegang.ok, 'zonder Topo: app hoort het');
  await q('delete from public.leer_events where kind_id = $1', [kBt.id]); await q('delete from public.voortgang where kind_id = $1', [kBt.id]); await q('delete from public.apparaten where kind_id = $1', [kBt.id]); }
// ---------- Verkeer op Niveau als extra bij Taal (geen eigen server) ----------
{ const kBv = (await als(B, 'select id from public.kinderen limit 1'))[0];
  r = await ouder('tB', { actie: 'koppelcode', kind: kBv.id, app: 'verkeer' }); gelijk(r.http, 402, 'Taal zonder Verkeer: geen koppelcode voor Verkeer');
  r = await ouder('tB', { actie: 'extra', module: 'verkeer', aan: true }); ok(r.ok && r.prijs === '58.00', 'Taal per jaar + Verkeer: €58 (kreeg ' + r.prijs + ')');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBv.id, app: 'verkeer' }); ok(r.ok && r.link.startsWith('https://verkeeropniveau.nl?koppel='), 'koppellink naar de Verkeer-app');
  r = await app('verkeer', { actie: 'koppel', code: r.code }, '10.0.0.2', 'https://taalenrekenenopniveau.nl'); ok(r.ok && r.toegang.ok, 'Verkeer-app gekoppeld');
  const tokV = r.code;
  r = await app('verkeer', { actie: 'sync2', id: kBv.id, code: tokV, staat: { v: 1, upd: 3, pt: 90, w: { '3V1-v1': { g: 2, f: 0, r: 2 } } }, events: [{ t: 'antw', eid: 'v1', id: '3V1-v1', goed: true }] }, '10.0.0.2', 'https://taalenrekenenopniveau.nl'); ok(r.ok && r.toegang.ok, 'Verkeer sync');
  gelijk((await q("select (staat->>'pt')::int pt from public.voortgang where kind_id = $1 and app = 'verkeer'", [kBv.id]))[0].pt, 90, 'voortgang Verkeer opgeslagen');
  r = await ouder('tB', { actie: 'extra', module: 'verkeer', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Verkeer weer uit');
  r = await app('verkeer', { actie: 'sync2', id: kBv.id, code: tokV, staat: { upd: 5 } }, '10.0.0.2', 'https://taalenrekenenopniveau.nl'); ok(r.ok && !r.toegang.ok, 'zonder Verkeer: app hoort het');
  await q('delete from public.leer_events where kind_id = $1', [kBv.id]); await q('delete from public.voortgang where kind_id = $1', [kBv.id]); await q('delete from public.apparaten where kind_id = $1', [kBv.id]); }

// ---------- Typen op Niveau als extra bij Taal (geen eigen server: koppelen en voortgang via Supabase) ----------
{ const kBy = (await als(B, 'select id from public.kinderen limit 1'))[0];
  r = await ouder('tB', { actie: 'koppelcode', kind: kBy.id, app: 'typen' }); gelijk(r.http, 402, 'Taal zonder Typen: geen koppelcode voor Typen');
  r = await ouder('tB', { actie: 'extra', module: 'typen', aan: true }); ok(r.ok && r.prijs === '58.00', 'Taal per jaar + Typen: €58 (kreeg ' + r.prijs + ')');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBy.id, app: 'typen' }); ok(r.ok && r.link.startsWith('https://typenopniveau.nl?koppel='), 'koppellink naar typenopniveau.nl');
  r = await app('typen', { actie: 'koppel', code: r.code }, '10.0.0.2', 'https://typenopniveau.nl'); ok(r.ok && r.toegang.ok, 'Typen-app gekoppeld');
  const tokY = r.code;
  r = await app('typen', { actie: 'sync2', id: kBy.id, code: tokY, staat: { v: 1, upd: 3, pt: 80, les: { l1: { ok: true, st: 2, apm: 31, nk: 96, n: 1 } } }, events: [{ t: 'item', eid: 'y1', soort: 'les', goed: true, sec: 45, apm: 31, nk: 96 }] }, '10.0.0.2', 'https://typenopniveau.nl'); ok(r.ok && r.toegang.ok, 'Typen sync');
  gelijk((await q("select (staat->>'pt')::int pt from public.voortgang where kind_id = $1 and app = 'typen'", [kBy.id]))[0].pt, 80, 'voortgang Typen opgeslagen');
  r = await ouder('tB', { actie: 'extra', module: 'typen', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Typen weer uit');
  r = await app('typen', { actie: 'sync2', id: kBy.id, code: tokY, staat: { upd: 5 } }, '10.0.0.2', 'https://typenopniveau.nl'); ok(r.ok && !r.toegang.ok, 'zonder Typen: app hoort het');
  await q('delete from public.leer_events where kind_id = $1', [kBy.id]); await q('delete from public.voortgang where kind_id = $1', [kBy.id]); await q('delete from public.apparaten where kind_id = $1', [kBy.id]); }

// ---------- Natuur & Techniek op Niveau als extra bij Taal (geen eigen server: koppelen en voortgang via Supabase) ----------
{ const kBn = (await als(B, 'select id from public.kinderen limit 1'))[0];
  r = await ouder('tB', { actie: 'koppelcode', kind: kBn.id, app: 'natuur' }); gelijk(r.http, 402, 'Taal zonder Natuur: geen koppelcode voor Natuur');
  r = await ouder('tB', { actie: 'extra', module: 'natuur', aan: true }); ok(r.ok && r.prijs === '58.00', 'Taal per jaar + Natuur: €58 (kreeg ' + r.prijs + ')');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBn.id, app: 'natuur' }); ok(r.ok && r.link.startsWith('https://natuurentechniekopniveau.nl?koppel='), 'koppellink naar natuurentechniekopniveau.nl');
  r = await app('natuur', { actie: 'koppel', code: r.code }, '10.0.0.2', 'https://natuurentechniekopniveau.nl'); ok(r.ok && r.toegang.ok, 'Natuur-app gekoppeld');
  const tokN = r.code;
  r = await app('natuur', { actie: 'sync2', id: kBn.id, code: tokN, staat: { ver: 2, upd: 3, niv: 4, pt: 80, ld: { 'M4.lichaam': { b: 60, n: 3 } } }, events: [{ t: 'item', eid: 'n1', ld: 'M4.lichaam', goed: true, sec: 12 }] }, '10.0.0.2', 'https://natuurentechniekopniveau.nl'); ok(r.ok && r.toegang.ok, 'Natuur sync');
  gelijk((await q("select (staat->>'pt')::int pt from public.voortgang where kind_id = $1 and app = 'natuur'", [kBn.id]))[0].pt, 80, 'voortgang Natuur opgeslagen');
  r = await ouder('tB', { actie: 'extra', module: 'natuur', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Natuur weer uit');
  r = await app('natuur', { actie: 'sync2', id: kBn.id, code: tokN, staat: { upd: 5 } }, '10.0.0.2', 'https://natuurentechniekopniveau.nl'); ok(r.ok && !r.toegang.ok, 'zonder Natuur: app hoort het');
  await q('delete from public.leer_events where kind_id = $1', [kBn.id]); await q('delete from public.voortgang where kind_id = $1', [kBn.id]); await q('delete from public.apparaten where kind_id = $1', [kBn.id]); }

// Begrijpend Lezen op Niveau (Sander 7-12): telt als vak in de staffel en zit in Compleet
gelijk([tarief('lezen', 'maand', 1).bedrag, tarief('combi', 'maand', 1, ['lezen']).bedrag, tarief('combi', 'maand', 1, ['engels', 'lezen', 'topo']).bedrag, tarief('taal', 'jaar', 1, ['lezen']).bedrag], ['3.95', '7.45', '8.95', '39.00'], 'Begrijpend Lezen in de staffel');
gelijk([pakketUitApps(['rekenen', 'taal', 'topo', 'lezen'], 'jaar').pakket, pakketUitApps(['lezen'], 'maand').pakket, pakketUitApps(['taal', 'lezen'], 'maand').extra], ['compleet', 'lezen', ['lezen']], 'Begrijpend Lezen: Compleet per jaar, los, of erbij');
{ const tot = new Date(Date.now() + 864e5).toISOString();
  ok(toegang({ status: 'actief', pakket: 'compleet', extra: [], betaald_tot: tot }, new Date(), 'lezen').ok && !toegang({ status: 'actief', pakket: 'combi', extra: [], betaald_tot: tot }, new Date(), 'lezen').ok, 'Begrijpend Lezen open in Compleet, niet in Rekenen + Taal'); }

// ---------- Begrijpend Lezen als extra bij Taal (op op-niveau.nl: koppelen en voortgang via Supabase) ----------
{ const kBl = (await als(B, 'select id from public.kinderen limit 1'))[0];
  r = await ouder('tB', { actie: 'koppelcode', kind: kBl.id, app: 'lezen' }); gelijk(r.http, 402, 'Taal zonder Begrijpend Lezen: geen koppelcode');
  r = await ouder('tB', { actie: 'extra', module: 'lezen', aan: true }); ok(r.ok && r.prijs === '39.00', 'Taal per jaar + Begrijpend Lezen: staffel €39 (kreeg ' + r.prijs + ')');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBl.id, app: 'lezen' }); ok(r.ok && r.link.startsWith('https://op-niveau.nl/begrijpend-lezen/?koppel='), 'koppellink naar op-niveau.nl/begrijpend-lezen/');
  r = await app('lezen', { actie: 'koppel', code: r.code }, '10.0.0.2', 'https://op-niveau.nl'); ok(r.ok && r.toegang.ok, 'Begrijpend Lezen gekoppeld');
  const tokL = r.code;
  r = await app('lezen', { actie: 'sync2', id: kBl.id, code: tokL, staat: { v: 1, upd: 3, niv: 4, klaar: { 'n4-bij-1': 5 } } }, '10.0.0.2', 'https://op-niveau.nl'); ok(r.ok && r.toegang.ok, 'Begrijpend Lezen sync');
  gelijk((await q("select (staat->>'niv')::int niv from public.voortgang where kind_id = $1 and app = 'lezen'", [kBl.id]))[0].niv, 4, 'voortgang Begrijpend Lezen opgeslagen');
  r = await ouder('tB', { actie: 'extra', module: 'lezen', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Begrijpend Lezen weer uit');
  await q('delete from public.leer_events where kind_id = $1', [kBl.id]); await q('delete from public.voortgang where kind_id = $1', [kBl.id]); await q('delete from public.apparaten where kind_id = $1', [kBl.id]); }

// ---------- Burgerschap op Niveau als extra bij Taal (geen eigen server: koppelen en voortgang via Supabase) ----------
{ const kBb = (await als(B, 'select id from public.kinderen limit 1'))[0];
  r = await ouder('tB', { actie: 'koppelcode', kind: kBb.id, app: 'burgerschap' }); gelijk(r.http, 402, 'Taal zonder Burgerschap: geen koppelcode voor Burgerschap');
  r = await ouder('tB', { actie: 'extra', module: 'burgerschap', aan: true }); ok(r.ok && r.prijs === '58.00', 'Taal per jaar + Burgerschap: €58 (kreeg ' + r.prijs + ')');
  r = await ouder('tB', { actie: 'koppelcode', kind: kBb.id, app: 'burgerschap' }); ok(r.ok && r.link.startsWith('https://burgerschapopniveau.nl?koppel='), 'koppellink naar burgerschapopniveau.nl');
  r = await app('burgerschap', { actie: 'koppel', code: r.code }, '10.0.0.2', 'https://burgerschapopniveau.nl'); ok(r.ok && r.toegang.ok, 'Burgerschap-app gekoppeld');
  const tokB = r.code;
  r = await app('burgerschap', { actie: 'sync2', id: kBb.id, code: tokB, staat: { v: 1, upd: 3, pt: 80, niv: 7, ld: { 'grondrechten.7': { b: 90, n: 4 } } }, events: [{ t: 'item', eid: 'b1', ld: 'grondrechten.7', goed: true, sec: 12 }] }, '10.0.0.2', 'https://burgerschapopniveau.nl'); ok(r.ok && r.toegang.ok, 'Burgerschap sync');
  gelijk((await q("select (staat->>'pt')::int pt from public.voortgang where kind_id = $1 and app = 'burgerschap'", [kBb.id]))[0].pt, 80, 'voortgang Burgerschap opgeslagen');
  r = await ouder('tB', { actie: 'extra', module: 'burgerschap', aan: false }); ok(r.ok && r.prijs === '29.00', 'B: Burgerschap weer uit');
  r = await app('burgerschap', { actie: 'sync2', id: kBb.id, code: tokB, staat: { upd: 5 } }, '10.0.0.2', 'https://burgerschapopniveau.nl'); ok(r.ok && !r.toegang.ok, 'zonder Burgerschap: app hoort het');
  await q('delete from public.leer_events where kind_id = $1', [kBb.id]); await q('delete from public.voortgang where kind_id = $1', [kBb.id]); await q('delete from public.apparaten where kind_id = $1', [kBb.id]); }

// snelheidsbeperking op koppelen
let geremd = false; for (let i = 0; i < 35; i++) { const x = await app('rekenen', { actie: 'koppel', code: 'AAAA-AAAA' }, '10.9.9.9'); if (x.http === 429) geremd = true; }
ok(geremd, 'te veel koppelpogingen vanaf één adres: 429');

// apparaat intrekken
const app1 = (await als(A, "select id from public.apparaten where omschrijving = 'Rekenen op Niveau'"))[0].id;
await als(B, 'select public.trek_apparaat_in($1)', [app1]);
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, events: [] }); ok(r.ok, 'B kan apparaat van A niet intrekken');
await als(A, 'select public.trek_apparaat_in($1)', [app1]);
r = await app('rekenen', { actie: 'sync2', id: kA.id, code: tok, events: [] }); gelijk(r.http, 401, 'ingetrokken apparaat: 401');

// =====================================================================
// 5. Na de proef: incasso's
// =====================================================================
const subA = (await abVan(A)).mollie_abonnement, klantA = (await q('select mollie_klant from public.ouders where id = $1', [A]))[0].mollie_klant;
NU = new Date(+NU + 9 * 864e5);
ok((await ouder('tA', { actie: 'status' })).toegang.ok, 'dag 9: incasso loopt nog, toegang blijft');
M.betalingen.tr_termijn01 = { id: 'tr_termijn01', status: 'paid', sequenceType: 'recurring', subscriptionId: subA, customerId: klantA, amount: { currency: 'EUR', value: '5.95' }, paidAt: NU.toISOString() };
await hook('tr_termijn01');
ab = await abVan(A); gelijk(ab.status, 'actief', 'eerste termijn betaald: actief');
gelijk(ab.betaald_tot.toISOString().slice(0, 10), plusMaanden(ab.proef_eind, 1).toISOString().slice(0, 10), 'betaald tot proefeinde + 1 maand');
await hook('tr_termijn01'); gelijk((await abVan(A)).betaald_tot.toISOString(), ab.betaald_tot.toISOString(), 'herhaalde webhook verlengt niet dubbel');
M.betalingen.tr_termijn02 = { id: 'tr_termijn02', status: 'paid', sequenceType: 'recurring', subscriptionId: subA, customerId: klantA, amount: { currency: 'EUR', value: '0.50' } };
await hook('tr_termijn02'); gelijk((await abVan(A)).betaald_tot.toISOString(), ab.betaald_tot.toISOString(), 'termijn met verkeerd bedrag verlengt niet');
M.betalingen.tr_termijn03 = { id: 'tr_termijn03', status: 'failed', sequenceType: 'recurring', subscriptionId: subA, customerId: klantA, amount: { currency: 'EUR', value: '5.95' } };
await hook('tr_termijn03'); gelijk((await abVan(A)).status, 'achterstand', 'mislukte incasso: achterstand');
NU = new Date(+ab.betaald_tot + 3 * 864e5); ok((await ouder('tA', { actie: 'status' })).toegang.ok, 'achterstand: nog 7 dagen toegang');
NU = new Date(+ab.betaald_tot + 8 * 864e5); ok(!(await ouder('tA', { actie: 'status' })).toegang.ok, 'achterstand: daarna dicht');
r = await ouder('tA', { actie: 'koppelcode', kind: kA.id, app: 'rekenen' }); gelijk(r.http, 402, 'geen koppelcode zonder toegang');
r = await app('taal', { actie: 'sync2', id: kA.id, code: tokTaal, staat: { niv: 3, upd: 9 }, events: [{ eid: 'x9' }] }, '10.0.0.1', 'https://taal-op-niveau.nl');
ok(r.ok && !r.toegang.ok && r.verwerkt.length === 0, 'zonder toegang: app hoort het, niets opgeslagen, events blijven op het apparaat');
M.betalingen.tr_termijn04 = { id: 'tr_termijn04', status: 'paid', sequenceType: 'recurring', subscriptionId: subA, customerId: klantA, amount: { currency: 'EUR', value: '5.95' }, paidAt: NU.toISOString() };
await hook('tr_termijn04'); ok((await ouder('tA', { actie: 'status' })).toegang.ok && (await abVan(A)).status === 'actief', 'na betaling weer open');
M.betalingen.tr_termijn04.amountChargedBack = { currency: 'EUR', value: '3.00' };
await hook('tr_termijn04'); gelijk((await abVan(A)).status, 'achterstand', 'teruggeboekte incasso: achterstand');
// achterstand: ouder betaalt zelf opnieuw met iDEAL; de oude incasso stopt, er komt een nieuw abonnement
r = await ouder('tA', { actie: 'start', pakket: 'combi', plan: 'maand', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
ok(r.ok && M.gestopt.includes(subA) && (await abVan(A)).mollie_abonnement === null && (await abVan(A)).status === 'achterstand', 'achterstand: opnieuw betalen kan, oude incasso gestopt');
{ const pX = Object.values(M.betalingen).at(-1); gelijk(pX.amount.value, '5.95', 'opnieuw betalen: volle maand, geen proef');
  Object.assign(pX, { status: 'paid', paidAt: NU.toISOString() }); await hook(pX.id);
  const abX = await abVan(A); ok(abX.status === 'actief' && abX.mollie_abonnement && abX.mollie_abonnement !== subA && +abX.betaald_tot > +NU, 'na opnieuw betalen: actief met nieuw abonnement');
  ok((await ouder('tA', { actie: 'status' })).toegang.ok, 'na opnieuw betalen: kinderen kunnen weer oefenen'); }

// =====================================================================
// 6. Opzeggen, export, verwijderen
// =====================================================================
NU = new Date();
r = await ouder('tB', { actie: 'opzeggen' }); ok(r.ok && M.gestopt.includes((await abVan(B)).mollie_abonnement), 'B zegt op tijdens proef: Mollie-abonnement gestopt');
const abB = await abVan(B); gelijk(abB.status, 'opgezegd', 'status opgezegd');
ok((await ouder('tB', { actie: 'status' })).toegang.ok, 'opgezegd: toegang tot einde proef');
NU = new Date(+abB.betaald_tot + 1000); ok(!(await ouder('tB', { actie: 'status' })).toegang.ok, 'opgezegd: precies na einde proef dicht');
NU = new Date();
r = await ouder('tB', { actie: 'export' });
ok(r.ok && r.export.account.email === undefined && r.export.kinderen.length === 1 && r.export.kinderen[0].bijnaam === 'Sam' && r.export.betalingen.length >= 1, 'export met alle gegevens');
r = await ouder('tA', { actie: 'export' }); ok(r.export.kinderen[0].voortgang.length === 3 && r.export.kinderen[0].aantal_antwoorden === 2, 'export A met voortgang');
r = await ouder('tA', { actie: 'verwijderen', bevestig: 'ja' }); ok(!r.ok, 'verwijderen vraagt bevestiging');
const betalingenA = (await q('select count(*)::int n from public.betalingen where ouder_id = $1', [A]))[0].n;
// een incasso die al onderweg is (nog te annuleren) en een die niet meer te annuleren is
M.betalingen.tr_onderweg = { id: 'tr_onderweg', customerId: klantA, subscriptionId: subA, status: 'pending', isCancelable: true, sequenceType: 'recurring', amount: { currency: 'EUR', value: '5.95' } };
M.betalingen.tr_laat0001 = { id: 'tr_laat0001', customerId: klantA, subscriptionId: subA, status: 'pending', isCancelable: false, sequenceType: 'recurring', amount: { currency: 'EUR', value: '5.95' } };
r = await ouder('tA', { actie: 'verwijderen', bevestig: 'VERWIJDER' }); ok(r.ok, 'account A verwijderd');
gelijk((await q('select count(*)::int n from public.kinderen where ouder_id = $1', [A]))[0].n, 0, 'kinderen weg');
gelijk((await q('select count(*)::int n from public.voortgang'))[0].n, 0, 'voortgang weg');
gelijk((await q('select count(*)::int n from public.leer_events'))[0].n, 0, 'antwoorden weg');
gelijk((await q('select count(*)::int n from public.apparaten'))[0].n, 0, 'apparaten weg');
gelijk((await q('select count(*)::int n from public.betalingen where ouder_id is null'))[0].n >= betalingenA, true, 'betalingen bewaard zonder koppeling (bewaarplicht)');
ok(M.gestopt.includes(subA) && M.mandatenIn.length === 1, 'Mollie-abonnement gestopt en mandaat ingetrokken');
ok((M.geannuleerd || []).includes('tr_onderweg') && !(M.geannuleerd || []).includes('tr_laat0001'), 'verwijderen: incasso die al onderweg is wordt geannuleerd');
M.betalingen.tr_laat0001.status = 'paid'; await hook('tr_laat0001');
ok(M.terug.some(t => t.betaling === 'tr_laat0001' && t.bedrag === '5.95'), 'verwijderen: incasso die toch binnenkomt wordt helemaal terugbetaald');
await hook('tr_laat0001'); gelijk(M.terug.filter(t => t.betaling === 'tr_laat0001').length, 1, 'webhook twee keer: maar één keer terugbetaald');
// zelfde e-mailadres, nieuw account: geen tweede proef
const A2 = await nieuweGebruiker('anna@voorbeeld.nl'); tokens.tA2 = { id: A2, email: 'Anna@Voorbeeld.nl ' };
r = await ouder('tA2', { actie: 'status' }); ok(!r.proefMogelijk, 'geen nieuwe proef voor hetzelfde e-mailadres');
await ouder('tA2', { actie: 'start', pakket: 'rekenen', plan: 'maand', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
gelijk(Object.values(M.betalingen).at(-1).amount.value, '3.95', 'zonder proef: eerste betaling is de volle maand (€3,95)');
ok(!JSON.stringify(await q('select * from prive.proef_gebruikt')).includes('anna'), 'e-mailadres alleen als hash bewaard');

// =====================================================================
// 7. Beheer (Sander) alleen met tweestapsverificatie
// =====================================================================
const S = await nieuweGebruiker('beheer@voorbeeld.nl'); await q('insert into public.beheerders(user_id) values ($1)', [S]);
ok(await mislukt(() => als(S, 'select beheer_overzicht()', [], 'aal1')), 'beheer zonder 2FA geweigerd');
const ov = (await als(S, 'select beheer_overzicht() o', [], 'aal2'))[0].o;
ok(ov.ouders === 3 && ov.recent.length === 3 && ov.recent.some(x => x.oud_account === true && /^cst_/.test(x.mollie_klant)) && !JSON.stringify(ov).includes('@voorbeeld.nl'), 'beheeroverzicht met 2FA, zonder e-mailadressen');
gelijk((await als(S, 'select count(*)::int n from public.kinderen', [], 'aal2'))[0].n, 1, 'beheer ziet alle kinderen');
gelijk((await als(S, 'select count(*)::int n from public.kinderen', [], 'aal1'))[0].n, 0, 'zonder 2FA ziet beheer niets extra');
ok((await q("select count(*)::int n from public.logboek where soort = 'beheer_bekeken'"))[0].n === 1, 'inzage beheer wordt gelogd');

// =====================================================================
// 8. Ouderaccount zonder e-mailadres: accountcode en reservecode (besluit Sander 3-12-2026)
// =====================================================================
const CODE = /^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){3}$/;
r = await ouder(null, { actie: 'account_maken' });
ok(r.ok && CODE.test(r.accountcode) && CODE.test(r.reservecode) && r.accountcode !== r.reservecode, 'nieuw account: accountcode en reservecode (16 tekens)');
const inlog1 = await accountInlog(r.accountcode), C1 = (await q('select id, email from auth.users where email = $1', [inlog1.email]))[0];
ok(C1 && /^o[0-9a-f]{40}@ouder\.op-niveau\.nl$/.test(C1.email) && WW[C1.id] === normaliseerAccountcode(r.accountcode), 'in Supabase Auth alleen een afgeleid inlogadres, geen e-mailadres');
ok(!JSON.stringify(await q('select * from prive.herstelcodes')).includes(normaliseerAccountcode(r.reservecode)), 'reservecode alleen als hash bewaard');
gelijk((await accountInlog(r.accountcode.toLowerCase().replace(/-/g, ' '))).email, inlog1.email, 'accountcode werkt ook met kleine letters en spaties');
tokens.tC = { id: C1.id, email: C1.email };
r = await ouder('tC', { actie: 'status' }); ok(r.ok && r.accountcode === true && r.proefMogelijk === true && r.weekmail === undefined, 'status: account met accountcode, proef mogelijk, geen weekmail meer');
ok(!(await ouder('tC', { actie: 'weekmail', aan: true })).ok, 'weekmail aanzetten bestaat niet meer');
const kC = (await ouder('tC', { actie: 'kind_toevoegen', bijnaam: 'Vos', groep: 'groep 6' })).kind;
ok(kC && kC.bijnaam === 'Vos', 'kind met bijnaam');
r = await ouder('tC', { actie: 'weekoverzicht' }); ok(r.ok && r.kinderen.length === 1 && r.kinderen[0].bijnaam === 'Vos' && Array.isArray(r.kinderen[0].apps), 'weekoverzicht in het portaal');
const eersteReserve = (await ouder(null, { actie: 'herstel', reservecode: 'AAAA-BBBB-CCCC-DDDD' }));
ok(!eersteReserve.ok && eersteReserve.http === 403, 'verkeerde reservecode geweigerd');
const vorige = await ouder(null, { actie: 'account_maken' });   // ander account, om de reservecode van C te testen hieronder niet te verwarren
r = await ouder('tC', { actie: 'nieuwe_codes' }); const codesC = r;
ok(r.ok && CODE.test(r.accountcode) && (await q('select email from auth.users where id = $1', [C1.id]))[0].email === (await accountInlog(r.accountcode)).email, 'ingelogd nieuwe codes maken: de oude accountcode werkt niet meer');
r = await ouder(null, { actie: 'herstel', reservecode: codesC.reservecode.toLowerCase() });
ok(r.ok && CODE.test(r.accountcode) && r.accountcode !== codesC.accountcode && (await q('select email from auth.users where id = $1', [C1.id]))[0].email === (await accountInlog(r.accountcode)).email, 'met de reservecode zelf een nieuwe accountcode maken');
ok(!(await ouder(null, { actie: 'herstel', reservecode: codesC.reservecode })).ok, 'een gebruikte reservecode werkt niet nog eens');
// oud account met e-mailadres stapt over
r = await ouder('tB', { actie: 'nieuwe_codes' });
const emailB = (await q('select email from auth.users where id = $1', [B]))[0].email;
ok(r.ok && emailB === (await accountInlog(r.accountcode)).email && !emailB.includes('bob'), 'oud account met e-mailadres stapt over op een accountcode; het e-mailadres is weg');
// beheer: beide codes kwijt, zoeken op Mollie-klantnummer
const klantB = (await q('select mollie_klant from public.ouders where id = $1', [B]))[0].mollie_klant;
tokens.tS1 = { id: S, email: 'beheer@voorbeeld.nl', aal: 'aal1' }; tokens.tS2 = { id: S, email: 'beheer@voorbeeld.nl', aal: 'aal2' };
ok(!(await ouder('tS1', { actie: 'beheer_codes', mollie_klant: klantB })).ok, 'beheer zonder 2FA kan geen codes maken');
{ const r0 = await ouder('tS1', { actie: 'nieuwe_codes' });
  ok(r0.http === 409 && (await q('select email from auth.users where id = $1', [S]))[0].email === 'beheer@voorbeeld.nl', 'beheeraccount met e-mail wordt nooit omgezet naar een accountcode'); }
ok(!(await ouder('tB', { actie: 'beheer_codes', mollie_klant: klantB })).ok, 'een ouder kan geen codes van een ander maken');
r = await ouder('tS2', { actie: 'beheer_codes', mollie_klant: klantB });
ok(r.ok && (await q('select email from auth.users where id = $1', [B]))[0].email === (await accountInlog(r.accountcode)).email, 'beheer maakt nieuwe codes via het Mollie-klantnummer');
// beheer: gratis account met alle apps (master, eigen gezin)
ok(!(await ouder('tS1', { actie: 'beheer_vrij_account' })).ok && !(await ouder('tB', { actie: 'beheer_vrij_account' })).ok, 'alleen beheer met 2FA maakt een gratis account');
r = await ouder('tS2', { actie: 'beheer_vrij_account' });
{ const u = (await q('select id from auth.users where email = $1', [(await accountInlog(r.accountcode)).email]))[0];
  const ab = u && (await q('select * from public.abonnementen where ouder_id = $1', [u.id]))[0];
  ok(ab && ab.status === 'actief' && !ab.mollie_abonnement && toegang(ab, new Date(), 'rekenen').ok && toegang(ab, new Date(), 'burgerschap').ok && toegang(ab, new Date(), 'topo').ok && toegang(ab, new Date(), 'lezen').ok && toegang(ab, new Date(), 'natuur').ok && ab.pakket === 'compleet', 'gratis account: Compleet met alle apps (ook Begrijpend Lezen en N&T), zonder Mollie');
  ok(!(await ouder('tS2', { actie: 'beheer_vrij_account', tot: '2020-01-01' })).ok, 'gratis account: geen datum in het verleden');
  ok(toegang(ab, new Date(), 'digitaal').ok, 'Compleet: Digitaal op Niveau zit erin (Sander 23-12)');
  tokens.tVrij = { id: u.id, email: (await accountInlog(r.accountcode)).email };
  ok((await ouder('tVrij', { actie: 'status' })).gratis === true && !(await ouder('tB', { actie: 'status' })).gratis, 'status meldt een gratis account (en een betaald account niet)');
  const mollieVoor = JSON.stringify([M.abonnementen, M.betalingen]);
  for (const naam of ['Vrij1', 'Vrij2']) ok((await ouder('tVrij', { actie: 'kind_toevoegen', bijnaam: naam, groep: 'groep 5' })).ok, 'gratis account: kind toevoegen');
  ok(JSON.stringify([M.abonnementen, M.betalingen]) === mollieVoor && (await ouder('tVrij', { actie: 'status' })).toegang.ok, 'gratis account: kind erbij brengt niets in rekening bij Mollie');
  // Sanders eigen gratis account met de keurder (25-12): tot 10 kinderen, gewone accounts blijven op 4
  const meer = [];
  for (let i = 3; i <= 10; i++) { const r2 = await ouder('tVrij', { actie: 'kind_toevoegen', bijnaam: 'Vrij' + i, groep: 'groep 5' }); ok(r2.ok, 'gratis account: kind ' + i + ' erbij'); if (r2.ok) meer.push(r2.kind.id); }
  ok(!(await ouder('tVrij', { actie: 'kind_toevoegen', bijnaam: 'Vrij11', groep: 'groep 5' })).ok, 'gratis account: hooguit 10 kinderen');
  for (const id of meer) await ouder('tVrij', { actie: 'kind_verwijderen', kind: id }); }
// maandcode (Sander 23-12): één code voor veel gezinnen, een maand Compleet zonder iDEAL; elk nieuw account één keer
{ ok(!(await ouder('tB', { actie: 'beheer_maandcode', code: 'VRIENDEN', max: 2, tot: '2027-02-01' })).ok, 'maandcode: alleen beheer maakt er een');
  ok(!(await ouder('tS2', { actie: 'beheer_maandcode', code: 'OUD1', max: 5, tot: '2020-01-01' })).ok, 'maandcode: geen einddatum in het verleden');
  let m = await ouder('tS2', { actie: 'beheer_maandcode', code: 'vrienden', omschrijving: 'vrienden', max: 2, dagen: 30, tot: '2027-02-01' });
  ok(m.ok && m.maandcodes[0].code === 'VRIENDEN' && m.maandcodes[0].gebruikt === 0, 'maandcode: beheer maakt VRIENDEN (hoofdletters)');
  ok(!(await ouder('tS2', { actie: 'beheer_maandcode', code: 'VRIENDEN', max: 3, tot: '2027-02-01' })).ok, 'maandcode: dezelfde code kan niet twee keer');
  const nieuw = async () => { const id = await nieuweGebruiker('m' + (++M.n) + 'x@ouder.op-niveau.nl'); const t = 'tM' + M.n; tokens[t] = { id, email: 'm' + M.n + 'x@ouder.op-niveau.nl' }; await ouder(t, { actie: 'status' }); return t; };
  const mollieVoor = JSON.stringify([M.abonnementen, M.betalingen]);
  const a = await nieuw(), b = await nieuw(), c = await nieuw();
  ok((await ouder(a, { actie: 'maandcode_inwisselen', code: 'VRIENDEN' })).http === 400, 'maandcode: zonder akkoord voorwaarden geweigerd');
  ok((await ouder(a, { actie: 'maandcode_inwisselen', code: 'ONBEKEND', akkoord: VOORWAARDEN_VERSIE })).http === 403, 'maandcode: onbekende code geweigerd');
  r = await ouder(a, { actie: 'maandcode_inwisselen', code: 'vrienden', akkoord: VOORWAARDEN_VERSIE });
  const st = await ouder(a, { actie: 'status' });
  ok(r.ok && r.maand.dagen === 30 && st.gratis && st.maandcode && st.toegang.ok && st.abonnement.pakket === 'compleet', 'maandcode: nieuw account krijgt een maand Compleet, gratis');
  ok(Math.abs(+new Date(st.abonnement.betaald_tot) - (+NU + 30 * 864e5)) < 864e5, 'maandcode: loopt 30 dagen');
  ok((await ouder(a, { actie: 'maandcode_inwisselen', code: 'VRIENDEN', akkoord: VOORWAARDEN_VERSIE })).http === 409, 'maandcode: hetzelfde account kan niet nog een keer');
  ok((await ouder('tB', { actie: 'maandcode_inwisselen', code: 'VRIENDEN', akkoord: VOORWAARDEN_VERSIE })).http === 409, 'maandcode: niet voor een account met een abonnement');
  ok((await ouder(b, { actie: 'maandcode_inwisselen', code: 'VRIENDEN', akkoord: VOORWAARDEN_VERSIE })).ok, 'maandcode: een tweede gezin kan hem ook gebruiken');
  ok((await ouder(c, { actie: 'maandcode_inwisselen', code: 'VRIENDEN', akkoord: VOORWAARDEN_VERSIE })).http === 409 && !(await ouder(c, { actie: 'status' })).abonnement, 'maandcode: na het maximum (2) geweigerd, er komt niets bij');
  ok(JSON.stringify([M.abonnementen, M.betalingen]) === mollieVoor, 'maandcode: er gaat niets naar Mollie');
  m = await ouder('tS2', { actie: 'beheer_maandcode', code: 'VRIENDEN', actief: false });
  ok(m.ok && m.maandcodes[0].actief === false && m.maandcodes[0].gebruikt === 2, 'maandcode: beheer ziet het gebruik en zet de code uit');
  const na = new Date(+NU + 40 * 864e5), ab = (await q('select * from public.abonnementen where ouder_id = $1', [tokens[a].id]))[0];
  ok(!toegang(ab, na, 'rekenen').ok, 'maandcode: na de maand (en de paar dagen coulance) geen toegang meer (stopt vanzelf)');
  // verder na de gratis maand (wens 27, 29-12): kiezen kan in de laatste 7 dagen, de betaalde periode sluit aan, geen extra gratis week
  const NU0 = NU, abB = (await q('select * from public.abonnementen where ouder_id = $1', [tokens[b].id]))[0], eindB = +new Date(abB.betaald_tot);
  const kb = (await ouder(b, { actie: 'kind_toevoegen', naam: 'Fien', groep: 'groep 6' })).kind;
  ok((await ouder(b, { actie: 'status' })).maandVerder === null, 'maand verder: met nog 30 dagen te gaan nog niet');
  ok((await ouder(b, { actie: 'start', pakket: 'compleet', plan: 'jaar', akkoord: VOORWAARDEN_VERSIE, directStarten: true })).http >= 400, 'maand verder: eerder kiezen geweigerd (lopende gratis maand)');
  NU = new Date(eindB - 3 * 864e5);
  let sb = await ouder(b, { actie: 'status' });
  ok(sb.maandVerder && +new Date(sb.maandVerder) === eindB && !sb.proefMogelijk, 'maand verder: in de laatste 7 dagen kan het, zonder gratis week');
  // terugblik op de maand: alleen wat er al is
  await q("insert into public.leer_events(kind_id, app, eid, data, tijd) select $1, 'rekenen', 'mt' || i, jsonb_build_object('t','item','goed', i % 4 <> 0,'sec',30,'ld','x'), $2::timestamptz - (i || ' minutes')::interval from generate_series(1, 24) i", [kb.id, new Date(eindB - 5 * 864e5).toISOString()]);
  const tb = await ouder(b, { actie: 'maand_terugblik' });
  const rk = tb.ok && tb.kinderen[0].apps.find(x => x.app === 'rekenen');
  ok(rk && rk.cijfers.opgaven === 24 && rk.cijfers.pGoed === 75 && rk.cijfers.minuten === 12 && rk.cijfers.dagen === 1 && tb.kinderen[0].dagen === 1, 'maand terugblik: opgaven, procent goed, minuten en oefendagen over de maand');
  // twee vakken op één dag met elk 40 seconden: samen een oefendag (keuring 16)
  await q("insert into public.leer_events(kind_id, app, eid, data, tijd) select $1, x.app, 'md' || x.app, jsonb_build_object('t','item','goed',true,'sec',40,'ld','x'), $2::timestamptz from (values ('taal'), ('topo')) x(app)", [kb.id, new Date(eindB - 8 * 864e5).toISOString()]);
  const tb2 = await ouder(b, { actie: 'maand_terugblik' });
  ok(tb2.ok && tb2.kinderen[0].dagen === 2 && !('secPerDag' in tb2.kinderen[0].apps[0].cijfers), 'maand terugblik: minuten in verschillende vakken op één dag tellen samen als oefendag');
  ok((await ouder('tB', { actie: 'maand_terugblik' })).http === 404, 'maand terugblik: alleen voor een account met een gratis maand');
  // afgebroken betaling: de gratis maand loopt gewoon door
  r = await ouder(b, { actie: 'start', pakket: 'compleet', plan: 'jaar', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
  let pb = Object.values(M.betalingen).at(-1);
  ok(r.ok && pb.amount.value !== '0.01' && pb.sequenceType === 'first', 'maand verder: meteen de eerste betaling (geen €0,01-proef)');
  sb = await ouder(b, { actie: 'status' });
  ok(sb.toegang.ok && sb.abonnement.status === 'actief' && sb.maandcode, 'maand verder: tijdens het betalen blijft de gratis maand open');
  M.betalingen[pb.id].status = 'canceled'; await hook(pb.id);
  sb = await ouder(b, { actie: 'status' });
  ok(sb.toegang.ok && sb.abonnement.status === 'actief' && sb.maandcode, 'maand verder: afgebroken betaling, gratis maand loopt door');
  // nu betaald: het jaar begint op het einde van de gratis maand
  r = await ouder(b, { actie: 'start', pakket: 'compleet', plan: 'jaar', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
  pb = Object.values(M.betalingen).at(-1); M.betalingen[pb.id].status = 'paid'; M.betalingen[pb.id].paidAt = NU.toISOString(); await hook(pb.id);
  const abB2 = (await q('select * from public.abonnementen where ouder_id = $1', [tokens[b].id]))[0];
  const verwachtTot = new Date(eindB); verwachtTot.setMonth(verwachtTot.getMonth() + 12);
  ok(abB2.status === 'actief' && abB2.mollie_abonnement && Math.abs(+new Date(abB2.betaald_tot) - +verwachtTot) < 2 * 864e5, 'maand verder: betaald jaar sluit aan op het einde van de gratis maand');
  const mab = Object.values(M.abonnementen).at(-1);
  ok(mab && Math.abs(Date.parse(mab.startDate) - +verwachtTot) < 2 * 864e5, 'maand verder: eerste incasso pas na dat jaar');
  sb = await ouder(b, { actie: 'status' });
  ok(!sb.maandcode && !sb.gratis && sb.maandVerder === null, 'maand verder: daarna gewoon een betaald abonnement');
  // herroepen (keuring 19): vóór het einde van de gratis maand alles terug en de gratis maand loopt door
  await q('update public.betalingen set aangemaakt = $2 where ouder_id = $1', [tokens[b].id, new Date(eindB - 3 * 864e5).toISOString()]);   // de testdatabank zet now(), de test loopt vooruit
  NU = new Date(eindB - 864e5);
  const hr = await ouder(b, { actie: 'herroepen', bevestig: true });
  const abB3 = (await q('select * from public.abonnementen where ouder_id = $1', [tokens[b].id]))[0];
  ok(hr.ok && Number(hr.terugbetaald) === Number(pb.amount.value) && hr.gratisMaandTot, 'herroepen in de gratis maand: alles terug (' + hr.terugbetaald + ')');
  ok(abB3.status === 'actief' && !abB3.mollie_abonnement && Math.abs(+new Date(abB3.betaald_tot) - eindB) < 864e5, 'herroepen in de gratis maand: gratis maand loopt door tot het einde');
  sb = await ouder(b, { actie: 'status' });
  ok(sb.toegang.ok && sb.maandcode && sb.gratis, 'herroepen in de gratis maand: weer een gewone gratis maand');
  // na de maand, in de coulancedagen: verder gaan kan nog, de betaalde periode begint dan meteen
  NU = new Date(eindB + 3 * 864e5); sb = await ouder(b, { actie: 'status' });
  ok(sb.toegang.ok && sb.maandVerder && Math.abs(+new Date(sb.maandVerder) - +NU) < 864e5, 'maand verder: ook vlak na de maand (coulance), begint dan meteen');
  // daarna: geen toegang meer, en een gewoon abonnement starten kan (zonder proefweek)
  NU = new Date(eindB + 10 * 864e5); sb = await ouder(b, { actie: 'status' });
  ok(!sb.toegang.ok && sb.maandVerder === null && !sb.proefMogelijk, 'na de gratis maand: dicht, geen proefweek');
  r = await ouder(b, { actie: 'start', pakket: 'compleet', plan: 'maand', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
  ok(r.ok && /^https:/.test(r.betaalUrl || ''), 'na de gratis maand: gewoon een abonnement starten met iDEAL' + (r.ok ? '' : ' ' + JSON.stringify(r)));
  NU = NU0; }
// één proefweek per bankrekening: een tweede account met dezelfde rekening krijgt geen proef
let laatsteP = '';
async function proefMet(rekening) {
  const id = await nieuweGebruiker('o' + (++M.n) + 'x@ouder.op-niveau.nl'); laatsteP = 'tP' + M.n; tokens[laatsteP] = { id, email: 'o' + M.n + 'x@ouder.op-niveau.nl' };
  await ouder(laatsteP, { actie: 'start', pakket: 'taal', plan: 'maand', akkoord: VOORWAARDEN_VERSIE, directStarten: true });
  const p = Object.values(M.betalingen).at(-1);
  Object.assign(M.betalingen[p.id], { status: 'paid', paidAt: NU.toISOString(), details: { consumerName: 'Test', consumerAccount: rekening } });
  await hook(p.id); return abVan(id);
}
{ const a1 = await proefMet('NL55 INGB 0000 0000 01');
  gelijk(a1.status, 'proef', 'eerste proef met deze bankrekening');
  const a2 = await proefMet('nl55ingb0000000001');
  ok(a2.status === 'actief' && !a2.proef_eind && +new Date(a2.betaald_tot) <= +NU + 1e3, 'zelfde bankrekening, nieuw account: geen tweede proef, abonnement begint meteen');
  gelijk(M.abonnementen[a2.mollie_abonnement] ? M.abonnementen[a2.mollie_abonnement].startDate : datumNL(NU), datumNL(NU), 'eerste incasso vandaag');
  ok((await ouder(laatsteP, { actie: 'status' })).proefGeweigerd === true, 'portaal hoort dat de proef geweigerd is (rekening had al een proef)');
  ok((await ouder(laatsteP, { actie: 'status' })).toegang.ok, 'zonder proef: wel meteen toegang (de incasso volgt)');
  gelijk((await proefMet('NL55INGB0000000002')).status, 'proef', 'andere bankrekening: wel een proef');
  ok(!(await ouder(laatsteP, { actie: 'status' })).proefGeweigerd, 'met proef: geen melding over een geweigerde proef');
  const rij = await q('select hash from prive.proef_rekeningen');
  ok(rij.length === 2 && !JSON.stringify(rij).includes('INGB'), 'alleen een onleesbare code van de rekening bewaard, niet het nummer'); }
// remmen
for (let i = 0; i < 6; i++) await ouder(null, { actie: 'account_maken' }, SITE, '10.0.9.1');
ok((await ouder(null, { actie: 'account_maken' }, SITE, '10.0.9.1')).http === 429, 'hooguit 5 nieuwe accounts per uur per adres');

// voorleesstem Aoede: elke zin één keer opnemen, daarna hetzelfde bestand; niets over het kind; kostenrem per dag
{ const OPN = []; deps.spreek = async ({ t, taal, stem }) => { OPN.push({ t, taal, stem }); return new Uint8Array([1, 2, 3]); };
  const BEWAARD = {}; deps.bewaarStem = async (pad, mp3) => { BEWAARD[pad] = mp3.length; }; deps.stemUrl = pad => 'https://x.supabase.co/storage/v1/object/public/stem/' + pad;
  const stemF = stemHandler(deps);
  const stem = async (body, ipadres = '10.0.3.1', origin = 'https://rekenenopniveau.nl') => { const r = await stemF(new Request('https://x.supabase.co/functions/v1/stem', { method: 'POST', headers: { origin, 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': ipadres }, body: JSON.stringify(body) })); return Object.assign({ http: r.status }, await r.json()); };
  const a = await stem({ t: 'Hoeveel is  7 keer 8?', taal: 'nl' });
  ok(a.ok && /\/stem\/nl\/[0-9a-f]{32}\.mp3$/.test(a.url) && OPN.length === 1 && OPN[0].stem === 'nl-NL-Chirp3-HD-Aoede' && OPN[0].t === 'Hoeveel is 7 keer 8?', 'stem: zin opgenomen met Aoede (Nederlands) en bewaard');
  const b = await stem({ t: 'Hoeveel is 7 keer 8?', taal: 'nl' }, '10.0.3.2');
  ok(b.ok && b.url === a.url && OPN.length === 1, 'stem: dezelfde zin wordt niet opnieuw opgenomen');
  const e = await stem({ t: 'Hoeveel is 7 keer 8?', taal: 'en' });
  ok(e.ok && e.url !== a.url && OPN[1].stem === 'en-GB-Chirp3-HD-Aoede', 'stem: Engels apart, met de Britse stem');
  ok((await stem({ t: 'x'.repeat(301), taal: 'nl' })).http === 400 && (await stem({ t: 'hoi', taal: 'de' })).http === 400 && (await stem({ t: '   ', taal: 'nl' })).http === 400, 'stem: te lange tekst, andere taal of lege tekst geweigerd');
  ok((await stem({ t: 'hoi', taal: 'nl' }, '10.0.3.9', 'https://kwaadaardig.example')).http === 403, 'stem: alleen vanaf de eigen sites');
  ok((await stem({ t: 'Hoeveel is 7 keer 8?', taal: 'nl' }, '10.0.3.9', 'https://raw.githack.com')).ok, 'stem: ook vanaf de testlinks');
  const rij = await q('select * from prive.stem'); ok(rij.length === 2 && Object.keys(rij[0]).sort().join() === 'gemaakt,gh,sleutel,taal,tekens', 'stem: alleen sleutel, taal, aantal tekens, tijd en of hij op GitHub staat bewaard (geen tekst, niets over het kind)');
  { // ruimte voor de kinderen: het inlezen stopt bij de helft van de daggrens, een kind kan dan nog verder
    const onder = await stem({ t: 'Een zin onder de helft.', taal: 'nl', inlezen: true });
    ok(onder.ok && OPN.length === 3, 'stem: nachtelijk inlezen lukt wel zolang de helft van de daggrens niet op is');
    await q('delete from prive.stem where tekens = $1', ['Een zin onder de helft.'.length]); OPN.pop();
    await q("insert into prive.stem (sleutel, taal, tekens) values ('half', 'nl', $1)", [STEM_TEKENS_PER_DAG / 2]);
    const inl = await stem({ t: 'Een zin voor de nacht.', taal: 'nl', inlezen: true });
    ok(inl.http === 429 && inl.fout === 'vol' && OPN.length === 2, 'stem: nachtelijk inlezen stopt als de helft van de daggrens op is');
    const kind = await stem({ t: 'Een zin voor de nacht.', taal: 'nl' });
    ok(kind.ok && OPN.length === 3, 'stem: een kind krijgt dan nog wel een nieuwe zin (ruimte voor de kinderen)');
    await q("delete from prive.stem where sleutel = 'half' or tekens = $1", ['Een zin voor de nacht.'.length]); OPN.pop(); }
  await q("insert into prive.stem (sleutel, taal, tekens) values ('vol', 'nl', $1)", [STEM_TEKENS_PER_DAG]);
  const v = await stem({ t: 'Een nieuwe zin.', taal: 'nl' }); ok(v.http === 429 && v.fout === 'vol' && OPN.length === 2, 'stem: kostenrem per dag vol, dan geen nieuwe opnames');
  ok((await stem({ t: 'Hoeveel is 7 keer 8?', taal: 'nl' })).ok, 'stem: bestaande zinnen blijven werken als de rem vol is');
  const st = await stem({ actie: 'stand' });
  ok(st.ok && st.dag === STEM_TEKENS_PER_DAG + 40 && st.dagzinnen === 3 && st.over === 0 && st.grens === STEM_TEKENS_PER_DAG && st.zinnen === 3 && Object.keys(st).filter(k => k !== 'http').sort().join() === 'dag,dagzinnen,grens,maand,ok,over,zinnen', 'stem: stemteller geeft alleen totalen (geen tekst, geen adressen)');
  { const stemHoog = stemHandler(Object.assign({}, deps, { cfg: Object.assign({}, deps.cfg, { stemPerDag: STEM_TEKENS_PER_DAG * 10 }) }));
    const r = await stemHoog(new Request('https://x.supabase.co/functions/v1/stem', { method: 'POST', headers: { origin: 'https://rekenenopniveau.nl', 'content-type': 'text/plain', 'x-forwarded-for': '10.0.3.7' }, body: JSON.stringify({ t: 'Versneld ingelezen zin.', taal: 'nl' }) }));
    const j = await r.json(); ok(r.status === 200 && j.url && OPN.length === 3, 'stem: tijdelijk hogere daggrens (secret STEM_TEKENS_PER_DAG) laat nieuwe zinnen door');
    await q('delete from prive.stem where tekens = $1', ['Versneld ingelezen zin.'.length]); OPN.pop(); }
  { const { stemSleutel } = await import('../supabase/functions/_shared/handlers.js');
    const k1 = await stemSleutel('nl', 'Hoeveel is 7 keer 8?'), k2 = await stemSleutel('nl', 'Nog nooit gehoord.');
    const bk = await stem({ actie: 'bekend', s: [k1, k2, 'geen-sleutel'] });
    ok(bk.ok && bk.bekend.length === 1 && bk.bekend[0] === k1 && OPN.length === 2, 'stem: dekking meten zegt welke zinnen er al zijn en neemt zelf niets op'); }
  { // op GitHub (Sander 31-12): staat gh aan, dan de url van stem of stem2 (op het eerste teken), anders Supabase
    const { stemSleutel } = await import('../supabase/functions/_shared/handlers.js');
    const k = await stemSleutel('nl', 'Hoeveel is 7 keer 8?');
    await q('update prive.stem set gh = true where sleutel = $1', [k]);
    const zonder = await stem({ t: 'Hoeveel is 7 keer 8?', taal: 'nl' });
    ok(zonder.ok && /supabase\.co\/storage/.test(zonder.url) && !zonder.reserve, 'stem: client zonder gh:1 krijgt nooit stem.op-niveau.nl (kan niet terugvallen)');
    const g = await stem({ t: 'Hoeveel is 7 keer 8?', taal: 'nl', gh: 1 });
    const host = k[0] <= '7' ? 'stem.op-niveau.nl' : 'stem2.op-niveau.nl';
    ok(g.ok && g.url === 'https://' + host + '/nl/' + k + '.mp3' && OPN.length === 2, 'stem: opname op GitHub krijgt de url van ' + host);
    ok(g.reserve === 'https://x.supabase.co/storage/v1/object/public/stem/nl/' + k + '.mp3', 'stem: opname op GitHub krijgt ook de Supabase-url als reserve');
    const s2 = await stem({ t: 'Hoeveel is 7 keer 8?', taal: 'en', gh: 1 });
    ok(s2.ok && /supabase\.co\/storage/.test(s2.url), 'stem: opname die nog niet op GitHub staat, blijft uit Supabase komen');
    await q('update prive.stem set gh = false where sleutel = $1', [k]); }
  await q("delete from prive.stem where sleutel = 'vol'");
  { // vluchtig (thread 19, 1-1-2027): Woordjes van school. Wel Aoede, maar geen bestand, geen rij, alleen het aantal tekens
    const voorRij = (await q('select count(*)::int as n from prive.stem'))[0].n, voorBestand = Object.keys(BEWAARD).length, voorOpn = OPN.length;
    const w = 'Qzxwv mijn eigen woordje';
    const vl = await stem({ t: w, taal: 'en', vluchtig: true }, '10.0.3.20');
    ok(vl.ok && /^data:audio\/mpeg;base64,/.test(vl.audio) && !vl.url && OPN.length === voorOpn + 1 && OPN.at(-1).stem === 'en-GB-Chirp3-HD-Aoede', 'stem vluchtig: Aoede-opname direct terug als data-url');
    ok((await q('select count(*)::int as n from prive.stem'))[0].n === voorRij && Object.keys(BEWAARD).length === voorBestand, 'stem vluchtig: niets in de bucket en geen rij in prive.stem');
    const vr = await q('select * from prive.stem_vluchtig');
    ok(vr.length === 1 && Object.keys(vr[0]).sort().join() === 'dag,tekens' && vr[0].tekens === w.length && !JSON.stringify(vr).includes('Qzxwv'), 'stem vluchtig: alleen dag en aantal tekens geteld, geen tekst');
    const vl2 = await stem({ t: w, taal: 'en', vluchtig: true }, '10.0.3.20');
    ok(vl2.ok && OPN.length === voorOpn + 2 && (await q('select tekens from prive.stem_vluchtig'))[0].tekens === 2 * w.length, 'stem vluchtig: nooit uit een bewaarde opname, telt elke keer mee');
    await q("insert into prive.stem (sleutel, taal, tekens) values ('vol', 'nl', $1)", [STEM_TEKENS_PER_DAG]);
    ok((await stem({ t: w, taal: 'en', vluchtig: true }, '10.0.3.21')).http === 429, 'stem vluchtig: valt onder dezelfde dagrem');
    await q("delete from prive.stem where sleutel = 'vol'"); await q('delete from prive.stem_vluchtig'); } }

// ---------- Topo: overhoring van school klaarzetten in het portaal ----------
{ const OV = await nieuweGebruiker('topo-ouder@voorbeeld.nl'), OV2 = await nieuweGebruiker('topo-ander@voorbeeld.nl');
  tokens.tOV = { id: OV, email: 'topo-ouder@voorbeeld.nl' }; tokens.tOV2 = { id: OV2, email: 'topo-ander@voorbeeld.nl' };
  const kind = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Lot', 'groep 7') returning id", [OV]))[0].id;
  const ov = { naam: 'Topo blok 3', datum: '2026-12-18', gebied: 'nl', items: ['prov:groningen', 'plaats:nl:assen', 'prov:groningen'] };
  let x = await ouder('tOV', { actie: 'overhoring', kind, overhoring: ov });
  ok(x.ok && x.overhoringen.length === 1 && x.overhoringen[0].items.length === 2 && x.overhoringen[0].u, 'overhoring: klaargezet (dubbele plek eruit)');
  const id = x.overhoringen[0].id;
  const rij = (await q("select staat, upd from public.voortgang where kind_id = $1 and app = 'topo'", [kind]))[0];
  ok(rij && rij.staat.overhoringen[0].naam === 'Topo blok 3' && +rij.upd === 0, 'overhoring: in de Topo-voortgang, zonder de wijzigtijd van de staat op te hogen');
  gelijk((await ouder('tOV2', { actie: 'overhoring', kind, overhoring: ov })).http, 404, 'overhoring: niet bij het kind van een ander');
  gelijk((await ouder('tOV', { actie: 'overhoring', kind, overhoring: Object.assign({}, ov, { gebied: 'mars' }) })).http, 400, 'overhoring: onbekend gebied geweigerd');
  gelijk((await ouder('tOV', { actie: 'overhoring', kind, overhoring: Object.assign({}, ov, { items: ['<script>'] }) })).http, 400, 'overhoring: onbekende plek geweigerd');
  gelijk((await ouder('tOV', { actie: 'overhoring', kind, overhoring: Object.assign({}, ov, { items: [] }) })).http, 400, 'overhoring: zonder plekken geweigerd');
  gelijk((await ouder('tOV', { actie: 'overhoring', kind, overhoring: Object.assign({}, ov, { naam: '<b>x</b>' }) })).http, 400, 'overhoring: geen < > in de naam');
  gelijk((await ouder('tOV', { actie: 'overhoring', kind, overhoring: Object.assign({}, ov, { datum: '18-12-2026' }) })).http, 400, 'overhoring: rare datum geweigerd');
  // de app oefende intussen verder (nieuwere staat zonder deze overhoring): samenvoegen houdt hem, en de voortgang van het kind wint
  const server = (await q("select staat from public.voortgang where kind_id = $1 and app = 'topo'", [kind]))[0].staat;
  const appStaat = { upd: 5000, pt: 12, overhoringen: [{ id: 'oeigen', naam: 'Eigen', gebied: 'eu', items: ['land:ALB'] }] };
  let m = mergeStaat(server, appStaat);
  ok(m.pt === 12 && m.overhoringen.map(o => o.id).sort().join() === [id, 'oeigen'].sort().join(), 'overhoring: samenvoegen met de app houdt beide overhoringen en de nieuwste voortgang');
  // weghalen in het portaal: de oude versie in de app brengt hem niet terug
  x = await ouder('tOV', { actie: 'overhoring', kind, wis: id });
  ok(x.ok && x.overhoringen.length === 0, 'overhoring: weggehaald');
  const na = (await q("select staat from public.voortgang where kind_id = $1 and app = 'topo'", [kind]))[0].staat;
  m = mergeStaat(na, Object.assign({}, appStaat, { upd: 9e15, overhoringen: [server.overhoringen[0]] }));
  ok(m.overhoringen.find(o => o.id === id).weg === true, 'overhoring: weghalen wint van een oudere versie in de app');
  gelijk((await ouder('tOV', { actie: 'overhoring', kind, wis: id })).http, 404, 'overhoring: twee keer weghalen gaat niet');
  await q("delete from public.voortgang where kind_id = $1 and app = 'topo'", [kind]); }

{ const m = mergeStaat({ upd: 10, sterren: 30, pt: 400, w: { a: { r: 2 } } }, { upd: 20, sterren: 2, pt: 15, w: { b: { r: 1 } } });
  ok(m.sterren === 30 && m.pt === 400 && m.w.a && m.w.b && m.upd === 20, 'samenvoegen: nieuwer apparaat zet sterren en punten niet terug');
  const m2 = mergeStaat({ upd: 10, sterren: 3 }, { upd: 20, sterren: 9 }); ok(m2.sterren === 9, 'samenvoegen: meer sterren telt gewoon'); }

{ // namen nooit op de server, ook niet genest (Typen staat.diplomas.A.naam)
  const sc = schoonStaat({ niv: 4, naam: 'Mila', code: 'X', diplomas: { A: { naam: 'Mila', datum: '2026-12-20', wpm: 22 } }, lijst: [{ bijnaam: 'Vos', n: 1 }], ld: { 'r1': { naam_ld: 3 } }, lijsten: { l1: { naam: 'Kapitel 3' } } });
  ok(!JSON.stringify(sc).match(/Mila|Vos/) && sc.niv === 4 && sc.diplomas.A.wpm === 22 && sc.diplomas.A.datum === '2026-12-20' && sc.lijst[0].n === 1 && sc.ld.r1.naam_ld === 3 && sc.lijsten.l1.naam === 'Kapitel 3' && !('code' in sc),
    'schoonStaat haalt namen weg, ook genest, en laat de rest staan: ' + JSON.stringify(sc)); }
{ // vangrail: varianten, dieptegrens, diploma-arrays, events, __proto__
  let diep = { bijnaam: 'Mila', x: 1 }; for (let i = 0; i < 20; i++) diep = { x: diep };
  const sc = schoonStaat({ Naam: 'A', name: 'B', 'ｎａａｍ': 'C', ['na\u200bam']: 'D', ' bijnaam': 'E', Diplomas: { A: { Naam: 'F', extra: { naam: 'G' } } }, diploma: [{ naam: 'H', wpm: 3 }], diep, arr: JSON.parse('[[[[[[[[[[[[[[[{"voornaam":"I"}]]]]]]]]]]]]]]]'), ['__proto__']: { p: 1 }, niv: 2 });
  const tekst = JSON.stringify(sc);
  ok(!/:"[A-I]"/.test(tekst) && sc.niv === 2 && sc.diploma[0].wpm === 3, 'schoonStaat vangt hoofdletters, name, unicode, diploma-arrays en diepe nesting: ' + tekst);
  ok(!/Mila/.test(JSON.stringify(schoonStaat({ voor_naam: 'Mila', first_name: 'Mila', kindNaam: 'Mila', displayName: 'Mila', user: { name: 'Mila' }, kind: { naam: 'Mila' } }))), 'ook voor_naam, first_name, kindNaam, displayName en user.name gaan weg');
  // Slimme Start meten (privacy 19, 28-12): alleen eid, t, vak, deel en min 0-15; geen tijd, apparaat of extra veld
  ok(JSON.stringify(slimEvent({ eid: 's1', t: 'slim', vak: 'rekenen', deel: 'nieuw', min: 10, tijd: 1798000000000, apparaat: 'x', naam: 'Mila' })) === '{"eid":"s1","t":"slim","vak":"rekenen","deel":"nieuw","min":10}', 'slim-event: alleen vier velden (tijd, apparaat en naam vallen weg)');
  ok(slimEvent({ eid: 's2', t: 'slim', vak: 'rekenen', deel: 'nieuw', min: 16 }) === null && slimEvent({ eid: 's3', t: 'slim', vak: 'rekenen', deel: 'nieuw', min: 2.5 }) === null, 'slim-event: min alleen heel getal 0-15');
  ok(slimEvent({ eid: 's4', t: 'slim', vak: 'Mila', deel: 'nieuw', min: 3 }) === null && slimEvent({ eid: 's5', t: 'slim', vak: 'taal', deel: 'les', min: 3 }) === null, 'slim-event: onbekend vak of deel wordt niet bewaard');
  ok(JSON.stringify(schoonEvent({ eid: 'e9', t: 'item', gegeven: 'Mila Jansen', extra: { bijnaam: 'Mila' } })) === '{"eid":"e9","t":"item","gegeven":"[eigen antwoord, 11 tekens]","extra":{}}', 'events krijgen dezelfde vangrail (en een getypte naam gaat niet mee)');
  { // foutgegevens van BL, Typen, Topo en Verkeer (1-1-2027, privacy 19): alleen vaste labels, getypte tekst gaat er ook hier uit
    const bl = { eid: 'f1', t: 'fout', domein: 'K', type: 'Feit of mening', niveau: 7, misc: 'Feit en mening verward', zeker: true };
    const ty = { eid: 'f2', t: 'fout', domein: 'A', type: 'Bovenrij', misc: 'Naastliggende toets' };
    gelijk(JSON.stringify(schoonEvent(JSON.parse(JSON.stringify(bl)))), JSON.stringify(bl), 'fout-event BL: vaste labels blijven staan');
    gelijk(JSON.stringify(schoonEvent(JSON.parse(JSON.stringify(ty)))), JSON.stringify(ty), 'fout-event Typen: vaste labels blijven staan');
    ok(!JSON.stringify(schoonEvent({ eid: 'f3', t: 'fout', domein: 'A', type: 'Hoofdsteden', gegeven: 'Mila Jansen' })).includes('Mila'), 'fout-event: een getypt antwoord gaat nooit mee');
  }
  { // getypte tekst ('gegeven'): één strikte witte lijst, alleen op de waarde (keuring 16 GV2, 24-12)
    const fout = GEGEVEN_GEVALLEN.filter(x => { const r = schoonEvent({ t: 'fout', vorm: 'mc', gegeven: x[0], juist: (x[2] != null ? x[2] : '7') }).gegeven; return r !== x[1] });
    ok(!fout.length, 'gegeven: ' + GEGEVEN_GEVALLEN.length + ' invoeren geven precies de verwachte uitkomst, ook met vorm mc ' + JSON.stringify(fout));
    const lek = GEGEVEN_GEVALLEN.filter(([g, w]) => /Lisa|Sanne|Sem|Zoë|moeder|gepest|Dorpsstraat|@|gmail|2015|1234|5678/.test(w));
    ok(!lek.length, 'geen namen in zinnen, adressen, datums, mail of telefoon in de uitkomst ' + JSON.stringify(lek));
    const twee = GEGEVEN_GEVALLEN.filter(x => { const j = (x[2] != null ? x[2] : '7'), a = gegevenSchoon(x[0], j); return gegevenSchoon(a, j) !== a });
    const zonderJuist = ['Lisa', 'hond', 'Zwolle', 'zin 3: liep'].filter(g => !/^(zin 3: )?\[eigen antwoord/.test(schoonEvent({ t: 'fout', gegeven: g }).gegeven));
    ok(!zonderJuist.length, 'zonder juist gaat een los woord nooit door (GV3-01) ' + JSON.stringify(zonderJuist));
    ok(!twee.length, 'twee keer schoonmaken geeft hetzelfde (ook "zin N: [eigen antwoord …]") ' + JSON.stringify(twee));
    const ev = schoonEvent({ eid: 'e10', t: 'fout', gegeven: 'ik heet Lisa', n: { vorm: 'open', gegeven: 'https://a.nl/b' } });
    ok(/^\[eigen antwoord/.test(ev.gegeven) && /^\[eigen antwoord/.test(ev.n.gegeven), 'gegeven ook genest en zonder vorm schoon');
    const st = schoonStaat({ fb: { k1: { vorm: 'mc', gegeven: 'ik heet Lisa de Vries', juist: '3' }, k2: { vorm: 'open', gegeven: '125', juist: '12,5' } }, niv: 3 });
    ok(/^\[eigen antwoord/.test(st.fb.k1.gegeven) && st.fb.k2.gegeven === '125' && st.niv === 3, 'oude foutenbank met vorm mc en ruwe tekst: ook schoon (GV2-01)'); }
  const sq = (await q(`select prive.zonder_namen($1::jsonb) j`, [JSON.stringify({ Naam: 'A', diep, lijsten: { l1: { naam: 'Kapitel 3' } }, diploma: [{ naam: 'H', wpm: 3 }] })]))[0].j;
  const vast = x => x && typeof x === 'object' ? (Array.isArray(x) ? x.map(vast) : Object.fromEntries(Object.keys(x).sort().map(k => [k, vast(x[k])]))) : x;
  gelijk(JSON.stringify(vast(sq)), JSON.stringify(vast(schoonStaat({ Naam: 'A', diep, lijsten: { l1: { naam: 'Kapitel 3' } }, diploma: [{ naam: 'H', wpm: 3 }] }))), 'database en server maken een staat op dezelfde manier schoon'); }
// testvakken (Sander 28-12): Digitaal en Economie alvast open voor aangevinkte kinderen in één account, verder voor niemand
{ const acc = (await ouder('tS2', { actie: 'beheer_vrij_account' })).accountcode, u = (await q('select id, email from auth.users where email = $1', [(await accountInlog(acc)).email]))[0];
  tokens.tTest = { id: u.id, email: u.email };
  const kind = async (t, naam) => (await ouder(t, { actie: 'kind_toevoegen', bijnaam: naam, groep: 'groep 6' })).kind.id;
  const K1 = await kind('tTest', 'Test1'), K2 = await kind('tTest', 'Test2'), K3 = await kind('tTest', 'Winkel');
  const vreemd = (await q('select id from public.kinderen where ouder_id <> $1 limit 1', [u.id]))[0].id;
  const kindcode = async k => (await ouder('tTest', { actie: 'koppellinks', kind: k })).kinderen.find(x => x.id === k).code;
  const alles = async k => (await app('alle', { actie: 'koppelalles', code: await kindcode(k) })).sleutels;
  const voor = await alles(K1);
  ok(voor.rekenen && !voor.digitaal && !voor.economie, 'testvakken: staan standaard dicht, ook in een gratis Compleet-account');
  ok(!(await ouder('tTest', { actie: 'koppelcode', kind: K1, app: 'economie' })).ok, 'testvakken: geen koppelcode voor Economie zonder testtoegang');
  for (const t of ['tS1', 'tTest', 'tB']) ok(!(await ouder(t, { actie: 'beheer_testvakken', accountcode: acc, kinderen: [K1] })).ok, 'testvakken: alleen beheer met 2FA zet ze aan (' + t + ')');
  ok(!(await ouder('tS2', { actie: 'beheer_testvakken', accountcode: 'AAAA-AAAA-AAAA-AAAA' })).ok, 'testvakken: onbekende accountcode wordt geweigerd');
  ok(!(await ouder('tS2', { actie: 'beheer_testvakken', accountcode: acc, kinderen: [K1, vreemd] })).ok && !(await q('select 1 from prive.testvakken')).length, 'testvakken: een kind van een ander account kan niet, en dan verandert er niets');
  let t = await ouder('tS2', { actie: 'beheer_testvakken', accountcode: acc });
  ok(t.ok && t.kinderen.length === 3 && t.kinderen.every(k => !k.aan), 'testvakken: eerst zien wie er in het account zit, alles uit');
  t = await ouder('tS2', { actie: 'beheer_testvakken', accountcode: acc, kinderen: [K1, K2] });
  ok(t.ok && t.kinderen.filter(k => k.aan).length === 2 && !t.kinderen.find(k => k.id === K3).aan, 'testvakken: precies de aangevinkte kinderen staan aan');
  const bij = await app('alle', { actie: 'vakkenbij', sleutel: voor.rekenen, heeft: Object.keys(voor) });
  gelijk(Object.keys(bij.sleutels).sort(), ['digitaal', 'economie'], 'testvakken: een al gekoppeld apparaat krijgt ze er vanzelf bij');
  const winkel = await alles(K3), tweede = await alles(K2);
  ok(winkel.rekenen && !winkel.digitaal && !winkel.economie, 'testvakken: een niet aangevinkt kind in hetzelfde account (keurder) krijgt ze niet via de kindcode');
  gelijk(Object.keys((await app('alle', { actie: 'vakkenbij', sleutel: winkel.rekenen, heeft: Object.keys(winkel) })).sleutels), [], 'testvakken: en ook niet via vakkenbij');
  ok(tweede.digitaal && tweede.economie, 'testvakken: een aangevinkt kind krijgt ze ook bij een nieuwe koppeling');
  for (const vak of ['digitaal', 'economie']) {
    const s = bij.sleutels[vak], k = await app(vak, { actie: 'koppel', id: s.i, token: s.t });
    ok(k.ok && k.toegang.ok && k.staat === null, vak + ': koppelen met de sleutel van het startscherm');
    const z = await app(vak, { actie: 'sync2', id: s.i, code: s.t, staat: { niv: 3, upd: 1000 }, events: [] });
    ok(z.ok && z.toegang.ok && (await app(vak, { actie: 'koppel', id: s.i, token: s.t })).staat.niv === 3, vak + ': voortgang wordt bewaard en komt terug'); }
  ok(!Object.values(PAKKETTEN).some(p => p.apps.includes('economie')) && !pakketUitApps(['economie']) && !APPS.includes('economie'), 'Economie is nergens te koop en zit niet in Compleet');
  await ouder('tS2', { actie: 'beheer_testvakken', accountcode: acc, kinderen: [] });
  const s = bij.sleutels.economie, dicht = await app('economie', { actie: 'sync2', id: s.i, code: s.t, staat: { niv: 1, upd: 2000 }, events: [] });
  ok(!dicht.toegang.ok && (await q("select staat from public.voortgang where kind_id = $1 and app = 'economie'", [K1]))[0].staat.niv === 3, 'testvakken: uitgezet, dan gaat het vak dicht en blijft de voortgang bewaard'); }
ok(APPS.includes('digitaal') && !deps.cfg.appDigitaal, 'Digitaal op Niveau staat in de vakkenlijst, maar zonder adres blijft het dicht (geen sleutels bij koppelalles/vakkenbij)');
console.log(`\nOuderomgeving: ${goed} controles goed, ${fouten} fout.`);
process.exit(fouten ? 1 : 0);
