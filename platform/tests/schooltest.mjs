// Test van de scholen-omgeving: echte Postgres (PGlite) met de echte migraties en de echte serverlogica (school.js).
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/schooltest.mjs
import { maakDb } from './testdb.mjs';
import { schoolHandler, nieuweInlogcode, schoneSamenvatting, klasInst } from '../supabase/functions/_shared/school.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const gelijk = (a, b, t) => ok(JSON.stringify(a) === JSON.stringify(b), t + ` (kreeg ${JSON.stringify(a)}, verwacht ${JSON.stringify(b)})`);

const { pg, q, db } = await maakDb();
async function als(id, sql, p = []) {
  return pg.transaction(async tx => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(id ? { sub: id, role: 'authenticated', aal: 'aal2' } : { role: 'anon' })]);
    await tx.query(`set local role ${id ? 'authenticated' : 'anon'}`);
    return (await tx.query(sql, p)).rows;
  });
}
const mislukt = async fn => { try { await fn(); return false; } catch (e) { return e.message || true; } };

let NU = new Date();
const tokens = {};
const deps = { db, nu: () => NU, async wie(t) { return tokens[t] || null; }, cfg: { origins: ['https://engelsopniveau.nl', 'https://op-niveau.nl'] } };
const F = schoolHandler(deps);
async function roep(app, body, { token, ipadres = '10.1.0.1', origin = 'https://engelsopniveau.nl' } = {}) {
  const h = { origin, 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': ipadres };
  if (token) h.authorization = 'Bearer ' + token;
  const r = await F(new Request('https://x.supabase.co/functions/v1/school?app=' + app, { method: 'POST', headers: h, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
}
async function gebruiker(email, aal = 'aal1') {
  const id = (await q('insert into auth.users(email) values ($1) returning id', [email]))[0].id;
  const t = 'tok-' + email; tokens[t] = { id, email, aal }; return { id, t };
}

// ---------- vaste regels ----------
const c = nieuweInlogcode();
ok(/^[A-HJKMNP-Z2-9]{5}-[A-HJKMNP-Z2-9]{5}$/.test(c), 'inlogcode: 10 tekens zonder 0/O/1/I/L');
ok(new Set(Array.from({ length: 200 }, () => nieuweInlogcode())).size === 200, 'inlogcodes zijn uniek');
gelijk(schoneSamenvatting({ 'Huidig niveau': 4, 'Naam': 'x', 'Lezen %': '', 'kwaad<script>': 3, 'tekst': 'abc', 'Opgaven gemaakt': 12.345 }),
  { 'Huidig niveau': 4, 'Lezen %': '', 'kwaadscript': 3, 'Opgaven gemaakt': 12.3 }, 'samenvatting: alleen getallen, geen naam, geen HTML');
gelijk(klasInst(null), { max: 12, toetsVrij: true, microfoon: false, opdracht: null }, 'klasinstelling standaard: microfoon uit, geen startniveau');

// ---------- RLS: niets via de API ----------
const sander = await gebruiker('sander@op-niveau.nl', 'aal2');
await q('insert into public.beheerders(user_id) values ($1)', [sander.id]);
for (const t of ['scholen', 'klassen', 'leerlingen', 'leerling_voortgang', 'leerling_events', 'school_docenten', 'klas_instellingen', 'school_logboek'])
  ok(await mislukt(() => als(sander.id, `select * from public.${t}`)), `RLS: ${t} niet leesbaar via de API (ook niet voor beheer)`);
ok(await mislukt(() => als(null, 'select * from prive.leerling_apparaten')), 'RLS: apparaten (prive) niet bereikbaar');
ok(await mislukt(() => als(sander.id, "insert into public.scholen(naam) values ('Nep')")), 'RLS: geen school aanmaken via de API');

// ---------- Op Niveau maakt een school ----------
const zonder2fa = await gebruiker('sander2@op-niveau.nl', 'aal1');
await q('insert into public.beheerders(user_id) values ($1)', [zonder2fa.id]);
let r = await roep('engels', { actie: 'school_maken', naam: 'De Test', email: 'directie@test.nl', apps: ['engels'] }, { token: zonder2fa.t });
ok(r.http === 403, 'school maken zonder tweestapsverificatie: geweigerd');
const gewoon = await gebruiker('ouder@thuis.nl');
r = await roep('engels', { actie: 'school_maken', naam: 'De Test', email: 'directie@test.nl', apps: ['engels'] }, { token: gewoon.t });
ok(r.http === 403, 'school maken als gewone gebruiker: geweigerd');
r = await roep('engels', { actie: 'school_maken', naam: 'De Test', email: 'Directie@Test.nl ', apps: ['engels', 'nep'], eind: '2027-07-31' }, { token: sander.t });
ok(r.ok && r.school.id, 'school gemaakt door Op Niveau (met 2FA)');
gelijk(r.school.apps, ['engels'], 'alleen bestaande apps');
const SCHOOL = r.school.id;
r = await roep('engels', { actie: 'school_maken', naam: 'Andere School', email: 'baas@andere.nl', apps: ['engels'] }, { token: sander.t });
const ANDERE = r.school.id;
ok((await roep('engels', { actie: 'scholen' }, { token: sander.t })).scholen.length === 2, 'beheer ziet de scholen');
ok((await roep('engels', { actie: 'actie' })).http === 401, 'zonder inloggen geen docentacties');

// ---------- schoolbeheerder neemt de uitnodiging aan ----------
const dir = await gebruiker('directie@test.nl');
r = await roep('engels', { actie: 'ik' }, { token: dir.t });
ok(r.ok && r.scholen.length === 1 && r.scholen[0].rol === 'beheerder' && r.scholen[0].naam === 'De Test', 'uitnodiging aangenomen bij het eerste inloggen: schoolbeheerder');
ok(!(await q('select 1 from prive.school_uitnodigingen where email = $1', ['directie@test.nl'])).length, 'uitnodiging is daarna weg');
const baas = await gebruiker('baas@andere.nl'); await roep('engels', { actie: 'ik' }, { token: baas.t });

// klassen
r = await roep('engels', { actie: 'klas_maken', school: SCHOOL, naam: 'Groep 7a', groep: 'groep 7' }, { token: dir.t });
ok(r.ok, 'klas gemaakt'); const K7 = r.klas.id;
r = await roep('engels', { actie: 'klas_maken', school: SCHOOL, naam: 'Groep 8', groep: 'groep 8' }, { token: dir.t }); const K8 = r.klas.id;
ok((await roep('engels', { actie: 'klas_maken', school: SCHOOL, naam: 'Groep 7a', groep: 'groep 7' }, { token: dir.t })).http === 409, 'dubbele klasnaam geweigerd');
ok((await roep('engels', { actie: 'klas_maken', school: SCHOOL, naam: '<b>x</b>', groep: 'groep 7' }, { token: dir.t })).http === 400, 'klasnaam met HTML geweigerd');
ok((await roep('engels', { actie: 'klas_maken', school: SCHOOL, naam: 'X', groep: 'groep 9' }, { token: dir.t })).http === 400, 'onbekend leerjaar geweigerd');
ok((await roep('engels', { actie: 'klas_maken', school: SCHOOL, naam: 'Inbraak', groep: 'groep 7' }, { token: baas.t })).http === 403, 'beheerder van een andere school kan hier geen klas maken');
ok((await roep('engels', { actie: 'school', school: SCHOOL }, { token: baas.t })).http === 403, 'andere school ziet deze school niet');

// leerlingen en codes
r = await roep('engels', { actie: 'leerlingen_maken', klas: K7, aantal: 3 }, { token: dir.t });
ok(r.ok && r.leerlingen.length === 3 && r.leerlingen[2].nummer === 3, '3 leerlingen gemaakt, genummerd');
const L1 = r.leerlingen[0], L2 = r.leerlingen[1];
ok(!(await q('select 1 from public.leerlingen where code_hash = $1', [L1.code])).length, 'code staat niet leesbaar in de database');
r = await roep('engels', { actie: 'leerlingen_maken', klas: K8, aantal: 2 }, { token: dir.t }); const L8 = r.leerlingen[0];
ok((await roep('engels', { actie: 'leerlingen_maken', klas: K7, aantal: 41 }, { token: dir.t })).http === 400, 'niet meer dan 40 per klas');
ok((await roep('engels', { actie: 'leerlingen_maken', klas: K7, aantal: 2 }, { token: baas.t })).http === 403, 'andere school kan geen leerlingen maken');

// leerkracht uitnodigen voor alleen groep 7a
r = await roep('engels', { actie: 'docent_uitnodigen', school: SCHOOL, email: 'juf@test.nl', klassen: [K7, 'geen-uuid'] }, { token: dir.t });
ok(r.ok && r.rol === 'docent', 'leerkracht uitgenodigd');
ok((await roep('engels', { actie: 'docent_uitnodigen', school: SCHOOL, email: 'geen-adres' }, { token: dir.t })).http === 400, 'ongeldig e-mailadres geweigerd');
const juf = await gebruiker('juf@test.nl');
r = await roep('engels', { actie: 'ik' }, { token: juf.t });
ok(r.scholen.length === 1 && r.scholen[0].rol === 'docent', 'juf is leerkracht van de school');
ok((await roep('engels', { actie: 'klas_maken', school: SCHOOL, naam: 'Juf', groep: 'groep 7' }, { token: juf.t })).http === 403, 'leerkracht kan geen klassen maken');
ok((await roep('engels', { actie: 'leerlingen_maken', klas: K7, aantal: 1 }, { token: juf.t })).http === 403, 'leerkracht kan geen codes maken');
ok((await roep('engels', { actie: 'export', school: SCHOOL }, { token: juf.t })).http === 403, 'leerkracht kan niet exporteren');

// ---------- leerling logt in ----------
const IP = { ipadres: '10.9.9.9' };
r = await roep('engels', { actie: 'aanmelden', code: 'AAAAA-AAAAA' }, IP);
ok(!r.ok && /klopt niet/.test(r.fout), 'verkeerde inlogcode: nette melding');
r = await roep('engels', { actie: 'aanmelden', code: 'ABC' }, IP);
ok(!r.ok && /10 tekens/.test(r.fout), 'te korte code: uitleg');
r = await roep('rekenen', { actie: 'aanmelden', code: L1.code }, IP);
ok(r.http === 403 && /gebruikt deze app/.test(r.fout), 'app die de school niet heeft: geweigerd');
r = await roep('engels', { actie: 'aanmelden', code: ' ' + L1.code.toLowerCase().replace('-', ' ') + ' ' }, IP);
ok(r.ok && r.code.startsWith('gz_') && r.naam === 'Nr 1' && r.klas === 'groep 7' && r.klasnaam === 'Groep 7a' && r.school === 'De Test', 'leerling ingelogd: nummer, leerjaar, klas en school');
gelijk(r.klasinst, { max: 12, toetsVrij: true, microfoon: false, opdracht: null }, 'klasinstelling mee bij inloggen');
let T1 = r.code; const ID1 = r.id;
ok(r.staat === null, 'nog geen voortgang');

// sync
r = await roep('engels', { actie: 'sync2', id: ID1, code: T1, events: [] });
ok(r.ok && r.vraagStaat, 'eerste sync zonder staat: server vraagt de staat');
r = await roep('engels', { actie: 'sync2', id: ID1, code: T1, staat: { niv: 4, naam: 'Lisa', code: T1, upd: 5, ld: { 'G4.a': { p3: 10, g3: 7, zf3: 1 } } },
  samenvatting: { 'Huidig niveau': 4, 'Opgaven gemaakt': 30, 'Lezen %': 55, 'Naam': 'Lisa' },
  events: [{ eid: 'e1', t: 'fout', niveau: 4, domein: 'G', leerdoel: 'G4.a', opgave: 'G4.a|mc', zeker: true, misc: 'ww-vorm', gegeven: '<img src=x onerror=alert(1)>', juist: 'goes' },
    { eid: 'e2', t: 'signaal', soort: 'vastgelopen', niveau: 4, pGoed: 30 }, { eid: 'e3', t: 'item', ld: 'G4.a' }, { eid: 'e4', t: 'toets', soort: 'Voormeting', niveau: 4, totaal: 50, perDomein: { G: 50 } }] });
ok(r.ok && r.verwerkt.length === 4, 'sync: alle events bevestigd');
const v = (await q('select staat, samenvatting from public.leerling_voortgang where leerling_id = $1', [ID1]))[0];
ok(v && v.staat.niv === 4 && v.staat.naam === '' && !v.staat.code && v.staat.klas === 'groep 7', 'voortgang opgeslagen zonder naam en zonder token');
ok(v.samenvatting['Huidig niveau'] === 4 && !('Naam' in v.samenvatting), 'samenvatting opgeslagen zonder naam');
gelijk((await q('select soort from public.leerling_events where leerling_id = $1 order by id', [ID1])).map(x => x.soort), ['fout', 'signaal', 'toets'], 'fout, signaal en toets bewaard, losse antwoorden (item) niet');
r = await roep('engels', { actie: 'sync2', id: ID1, code: T1, events: [{ eid: 'e1', t: 'fout' }] });
ok(r.ok && (await q('select count(*)::int n from public.leerling_events where leerling_id = $1', [ID1]))[0].n === 3, 'dubbel event niet twee keer');
ok((await roep('engels', { actie: 'sync2', id: ID1, code: 'gz_nep', events: [] })).http === 401, 'verkeerd token: geweigerd');
const L2r = await roep('engels', { actie: 'aanmelden', code: L2.code }, IP);
ok((await roep('engels', { actie: 'sync2', id: ID1, code: L2r.code, events: [] })).http === 401, 'token van een andere leerling: geweigerd');
ok((await roep('taal', { actie: 'sync2', id: ID1, code: T1, events: [] })).http === 401, 'token geldt alleen voor de eigen app');
const L8r = await roep('engels', { actie: 'aanmelden', code: L8.code }, IP);
await roep('engels', { actie: 'sync2', id: L8r.id, code: L8r.code, staat: { niv: 6, upd: 3 }, samenvatting: { 'Huidig niveau': 6 }, events: [{ eid: 'x1', t: 'fout', opgave: 'G6|mc', leerdoel: 'G6.b' }] });

// ---------- leerkracht ----------
r = await roep('engels', { actie: 'overzicht' }, { token: juf.t });
ok(r.ok && JSON.stringify(r.klassen) === '["Groep 7a"]', 'juf ziet alleen haar eigen klas');
ok(r.leerlingen.length === 3 && r.leerlingen.every(l => l.Klas === 'Groep 7a'), 'juf ziet de 3 leerlingen van groep 7a');
const rij = r.leerlingen.find(l => l['Leerling-ID'] === ID1);
ok(rij.Naam === 'Nr 1' && rij['Huidig niveau'] === 4 && rij['Lezen %'] === 55 && rij.Signalen.length === 1 && /vastgelopen/.test(rij.Signalen[0].tekst), 'rij met samenvatting en signaal');
ok(r.topfouten.length === 1 && r.topfouten[0].zeker === 1 && r.topmisc[0].naam === 'ww-vorm', 'hardnekkigste fouten en denkfouten');
ok(!JSON.stringify(r).includes('G6|mc'), 'fouten uit een andere klas niet zichtbaar');
r = await roep('engels', { actie: 'overzicht' }, { token: dir.t });
ok(r.klassen.length === 2 && r.leerlingen.length === 5, 'schoolbeheerder ziet alle klassen');
r = await roep('engels', { actie: 'leerling', id: ID1 }, { token: juf.t });
ok(r.ok && r.staat.niv === 4 && r.fouten.length === 1 && r.toetsen.length === 1 && r.toetsen[0].Soort === 'Voormeting', 'leerlingdetail: staat, fouten en toetsen');
ok(!r.fouten[0]['Gegeven antwoord'].includes('<'), 'antwoord van de leerling zonder HTML');
ok((await roep('engels', { actie: 'leerling', id: L8r.id }, { token: juf.t })).http === 403, 'leerling uit een andere klas: geweigerd');
ok((await roep('engels', { actie: 'leerling', id: ID1 }, { token: baas.t })).http === 403, 'andere school: geweigerd');
ok((await roep('engels', { actie: 'leerling', id: ID1 }, { token: gewoon.t })).http === 403, 'ouder zonder school: geweigerd');
ok((await roep('engels', { actie: 'leerling', id: "1' or 1=1--" }, { token: juf.t })).http === 400, 'ongeldige id: geweigerd');
r = await roep('engels', { actie: 'analyse', klas: 'Groep 7a' }, { token: juf.t });
ok(r.items.length === 1 && r.items[0].pogingen === 10 && r.items[0].goed === 7, 'analyse per leerdoel');
r = await roep('engels', { actie: 'effect' }, { token: juf.t });
ok(r.leerlingen.length === 1 && r.leerlingen[0].voor.totaal === 50, 'effectmeting: voormeting gevonden');

// klasinstelling
r = await roep('engels', { actie: 'klasinstelling', klas: 'Groep 7a', microfoon: true, opdracht: { titel: '<b>Toets</b>', niv: 4, n: 99 } }, { token: juf.t });
ok(r.ok && r.klasinst.microfoon === true && r.klasinst.opdracht.titel === 'bToets/b' && r.klasinst.opdracht.n === 40, 'klasinstelling opgeslagen en opgeschoond');
ok((await roep('engels', { actie: 'klasinstelling', klas: 'Groep 8', microfoon: true }, { token: juf.t })).http === 400, 'instelling van een andere klas: geweigerd');
r = await roep('engels', { actie: 'sync2', id: ID1, code: T1, events: [] });
ok(r.klasinst.microfoon === true && r.klasinst.opdracht.niv === 4, 'leerling krijgt de klasinstelling bij de volgende sync');
ok((await roep('taal', { actie: 'overzicht' }, { token: juf.t })).http === 403, 'app die de school niet heeft: geen dashboard');

// ---------- schoolbeheer ----------
r = await roep('engels', { actie: 'school', school: SCHOOL, klas: K7 }, { token: dir.t });
ok(r.ok && r.klassen.length === 2 && r.docenten.length === 2 && r.leerlingen.length === 3 && r.leerlingen[0].apparaten === 1, 'schoolinfo: klassen, leerkrachten en leerlingen');
// geen namen op de server: de kolom bestaat niet meer, een meegestuurde naam wordt genegeerd
ok(!(await q("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'leerlingen'")).some(c => c.column_name === 'naam'), 'leerlingen: geen naamkolom');
r = await roep('engels', { actie: 'leerling_wijzigen', id: ID1, naam: 'Lisa' }, { token: dir.t });
ok(r.ok && !JSON.stringify(await q('select * from public.leerlingen')).includes('Lisa'), 'meegestuurde naam wordt niet bewaard');
ok((await roep('engels', { actie: 'overzicht' }, { token: juf.t })).leerlingen.find(l => l['Leerling-ID'] === ID1).Naam === 'Nr 1', 'leerkracht ziet alleen het nummer');
r = await roep('engels', { actie: 'leerling_nieuwe_code', id: ID1 }, { token: dir.t });
ok(r.ok && r.code !== L1.code, 'nieuwe inlogcode');
ok((await roep('engels', { actie: 'sync2', id: ID1, code: T1, events: [] })).http === 401, 'oude apparaten uitgelogd na nieuwe code');
ok(!(await roep('engels', { actie: 'aanmelden', code: L1.code }, IP)).ok, 'oude code werkt niet meer');
r = await roep('engels', { actie: 'aanmelden', code: r.code }, IP); T1 = r.code;
ok(r.ok && r.staat.niv === 4 && r.naam === 'Nr 1', 'met de nieuwe code: voortgang terug');
r = await roep('engels', { actie: 'leerling_wijzigen', id: ID1, klas: K8 }, { token: dir.t });
ok(r.ok && r.nummer === 3, 'leerling naar een andere klas (nieuw schooljaar)');
ok((await roep('engels', { actie: 'leerling', id: ID1 }, { token: juf.t })).http === 403, 'juf ziet de verplaatste leerling niet meer');
r = await roep('engels', { actie: 'docent_klassen', school: SCHOOL, user: juf.id, klassen: [K7, K8] }, { token: dir.t });
ok(r.ok && (await roep('engels', { actie: 'overzicht' }, { token: juf.t })).klassen.length === 2, 'juf krijgt ook groep 8');
ok((await roep('engels', { actie: 'docent_klassen', school: SCHOOL, user: dir.id, rol: 'docent', klassen: [] }, { token: dir.t })).http === 400, 'beheerder maakt zichzelf niet per ongeluk leerkracht');
ok((await roep('engels', { actie: 'klas_verwijderen', klas: K8 }, { token: dir.t })).http === 400, 'klas verwijderen vraagt bevestiging');

// export
r = await roep('engels', { actie: 'export', school: SCHOOL }, { token: dir.t });
ok(r.ok && r.export.leerlingen.length === 5 && r.export.voortgang.length === 2 && r.export.gebeurtenissen.length >= 4 && r.export.logboek.length > 5, 'export van alle schoolgegevens');
ok(!JSON.stringify(r.export).includes('code_hash') && !JSON.stringify(r.export).includes('token'), 'export zonder hashes of tokens');

// ---------- leerkracht met een docentcode (zonder e-mail of naam) ----------
ok((await roep('engels', { actie: 'klas_docentcode', klas: K7 }, { token: juf.t })).http === 403, 'leerkracht maakt zelf geen docentcode');
r = await roep('engels', { actie: 'klas_docentcode', klas: K7 }, { token: dir.t });
ok(r.ok && /^[A-HJKMNP-Z2-9]{4}(-[A-HJKMNP-Z2-9]{4}){3}$/.test(r.code), 'schoolbeheerder maakt een docentcode van 16 tekens');
const DC = r.code;
ok(!JSON.stringify(await q('select * from public.klassen')).includes(DC.replace(/-/g, '')), 'docentcode staat alleen als hash in de database');
r = await roep('engels', { actie: 'klas_docentcode', klas: K7 }, { token: sander.t });
ok(r.ok && r.code !== DC, 'Op Niveau (2FA) kan elke school beheren, ook zonder eigen schoolbeheerder');
const DC2 = r.code;
ok(!(await roep('engels', { actie: 'docent_code', code: DC }, IP)).ok, 'oude docentcode werkt niet meer na een nieuwe');
r = await roep('engels', { actie: 'docent_code', code: DC2.toLowerCase().replace(/-/g, ' ') }, IP);
ok(r.ok && r.token.startsWith('dc.') && r.klas, 'leerkracht logt in met de docentcode (hoofdletters en streepjes maken niet uit)');
const DT = r.token;
ok(!(await q('select token_hash from prive.docent_sessies')).some(x => x.token_hash === DT), 'sessietoken alleen als hash');
r = await roep('engels', { actie: 'overzicht' }, { token: DT });
ok(r.ok && r.klassen.length === 1 && r.leerlingen.every(l => /^Nr \d+$/.test(l.Naam)), 'docentcode: alleen de eigen klas, leerlingen als nummer');
ok((await roep('engels', { actie: 'ik' }, { token: DT })).docentcode === true, 'ik: ingelogd met docentcode');
r = await roep('engels', { actie: 'klas_leerlingen' }, { token: DT });
ok(r.ok && r.leerlingen.length >= 1 && !('code_hash' in r.leerlingen[0]), 'kaartjes van de eigen klas (zonder codes)');
r = await roep('engels', { actie: 'leerling_erbij' }, { token: DT });
ok(r.ok && r.leerlingen.length === 1 && r.leerlingen[0].code, 'leerkracht maakt een extra kaartje');
const extra = r.leerlingen[0];
r = await roep('engels', { actie: 'leerling_nieuwe_code', id: extra.id }, { token: DT });
ok(r.ok && r.code, 'leerkracht maakt een nieuwe code voor een kaartje uit de eigen klas');
const uitK8 = (await q('select id from public.leerlingen where klas_id = $1 limit 1', [K8]))[0];
if (uitK8) ok((await roep('engels', { actie: 'leerling_nieuwe_code', id: uitK8.id }, { token: DT })).http === 403, 'docentcode: geen leerling uit een andere klas');
const ookK7 = (await q('select id from public.leerlingen where klas_id = $1 and id <> $2 order by nummer limit 1', [K7, extra.id]))[0].id;
r = await roep('engels', { actie: 'iep', rijen: [{ id: ookK7, moment: '2027-01', niveau: '6A', score: 61 }] }, { token: DT });
ok(r.ok && r.bewaard === 1, 'IEP-resultaat opgeslagen via docentcode');
ok((await roep('engels', { actie: 'iep', rijen: [{ id: ookK7, moment: '2027-01', niveau: '9z' }] }, { token: DT })).http === 400, 'onbekend IEP-niveau geweigerd');
if (uitK8) ok((await roep('engels', { actie: 'iep', rijen: [{ id: uitK8.id, moment: '2027-01', niveau: '6a' }] }, { token: DT })).http === 400, 'IEP voor een leerling uit een andere klas: geweigerd');
r = await roep('engels', { actie: 'overzicht' }, { token: DT });
ok(r.leerlingen.find(l => l['Leerling-ID'] === ookK7).IEP.niveau === '6a', 'IEP in het klassenoverzicht');
r = await roep('engels', { actie: 'werkbladdata' }, { token: DT });
ok(r.ok && r.leerlingen.length >= 1 && r.leerlingen.every(l => /^Nr \d+$/.test(l.naam) && Array.isArray(l.fb)), 'werkbladdata: per nummer open fouten en zwakke leerdoelen');
ok((await roep('engels', { actie: 'leerling_verwijderen', id: extra.id }, { token: DT })).ok, 'leerkracht wist een leerling uit de eigen klas');
for (const actie of ['school', 'export', 'klas_maken', 'klas_docentcode', 'docent_uitnodigen', 'scholen', 'leerling_wijzigen'])
  ok((await roep('engels', { actie, school: SCHOOL, klas: K7 }, { token: DT })).http === 403, 'docentcode mag niet: ' + actie);
ok((await roep('taal', { actie: 'overzicht' }, { token: DT })).http === 403, 'docentcode: app die de school niet heeft');
NU = new Date(Date.now() + 13 * 3600e3);
await q("update prive.docent_sessies set verloopt = now() - interval '1 minute'");
ok((await roep('engels', { actie: 'overzicht' }, { token: DT })).http === 401, 'sessie verloopt na 12 uur');
NU = new Date();
await q('select prive.scholen_opruimen()');
ok((await q('select count(*)::int n from prive.docent_sessies'))[0].n === 0, 'verlopen sessies opgeruimd');
let dcRem = 0; for (let i = 0; i < 32; i++) if ((await roep('engels', { actie: 'docent_code', code: 'AAAA-BBBB-CCCC-DDDD' }, { ipadres: '10.9.9.10' })).http === 429) dcRem++;
ok(dcRem === 2, `raden van docentcodes geremd na 30 fouten (${dcRem} geremd)`);
ok((await q("select count(*)::int n from public.school_logboek where soort = 'docent_ingelogd' and user_id is null"))[0].n >= 1, 'logboek: inloggen met docentcode, zonder persoon');
r = await roep('engels', { actie: 'sjablonen', id: ID1, code: T1 });
ok(r.ok && Array.isArray(r.blok) && Array.isArray(r.sterk), 'leerling haalt de lijst met twijfelvragen op');
ok((await roep('engels', { actie: 'sjablonen', id: ID1, code: 'fout' })).http === 401, 'twijfelvragen alleen met geldig apparaat');

// licentie voorbij
await q("update public.scholen set eind = '2020-01-01' where id = $1", [SCHOOL]);
ok((await roep('engels', { actie: 'sync2', id: ID1, code: T1, events: [] })).http === 403, 'licentie voorbij: leerling kan niet meer opslaan');
ok((await roep('engels', { actie: 'aanmelden', code: L2.code }, IP)).http === 403, 'licentie voorbij: niet meer inloggen');
await q('update public.scholen set eind = null where id = $1', [SCHOOL]);

// snelheidsrem op inloggen
// drie klassen van 30 op één schoolnetwerk (één internetadres) loggen tegelijk in, met wat typefouten ertussen
const SCHOOLNET = { ipadres: '10.5.5.5' };
let klasOk = 0, klasTotaal = 0;
for (const groep of ['groep 5', 'groep 6', 'groep 7']) {
  const k = (await roep('engels', { actie: 'klas_maken', school: SCHOOL, naam: 'Klas ' + groep, groep }, { token: dir.t })).klas.id;
  const ll = (await roep('engels', { actie: 'leerlingen_maken', klas: k, aantal: 30 }, { token: dir.t })).leerlingen;
  for (const [i, l] of ll.entries()) {
    if (i % 5 === 0) await roep('engels', { actie: 'aanmelden', code: 'TYPEF-OUTJE' }, SCHOOLNET);
    klasTotaal++; if ((await roep('engels', { actie: 'aanmelden', code: l.code }, SCHOOLNET)).ok) klasOk++;
  }
}
ok(klasTotaal === 90 && klasOk === 90, `hele klassen op één schoolnetwerk kunnen inloggen (${klasOk} van ${klasTotaal})`);
// raden: foute codes vanaf één adres worden geremd, ook een goede code daarna even
let rem = 0, voorRem = 0;
for (let i = 0; i < 105; i++) { const x = await roep('engels', { actie: 'aanmelden', code: 'ZZZZZ-ZZZZZ' }, { ipadres: '10.7.7.7' }); if (x.http === 429) rem++; else voorRem++; }
ok(rem === 5 && voorRem === 100, `na 100 foute codes vanaf één adres: geremd (${voorRem} door, ${rem} geremd)`);
ok((await roep('engels', { actie: 'aanmelden', code: L8.code }, { ipadres: '10.7.7.7' })).http === 429, 'adres dat codes raadt: ook goede code even geremd');
ok((await roep('engels', { actie: 'aanmelden', code: L8.code }, { ipadres: '10.7.7.8' })).ok, 'ander adres heeft geen last van de rem');
ok((await roep('engels', { actie: 'aanmelden', code: L8.code }, SCHOOLNET)).ok, 'schoolnetwerk met typefouten kan nog steeds inloggen');
// steeds opnieuw inloggen met dezelfde code: geremd per leerling
let perLl = 0; for (let i = 0; i < 25; i++) if ((await roep('engels', { actie: 'aanmelden', code: L8.code }, { ipadres: '10.6.' + i + '.1' })).http === 429) perLl++;
ok(perLl >= 3, 'één code heel vaak achter elkaar: geremd per leerling');

// wissen
ok((await roep('engels', { actie: 'school_wissen', school: SCHOOL, bevestig: 'verkeerd' }, { token: sander.t })).http === 400, 'school wissen vraagt de schoolnaam');
r = await roep('engels', { actie: 'school_wissen', school: SCHOOL, bevestig: 'De Test' }, { token: sander.t });
ok(r.ok, 'school gewist');
for (const t of ['klassen', 'leerlingen', 'leerling_voortgang', 'leerling_events', 'school_docenten', 'klas_instellingen'])
  ok((await q(`select count(*)::int n from public.${t}`))[0].n === (['klassen', 'leerlingen', 'school_docenten'].includes(t) ? (t === 'school_docenten' ? 1 : 0) : 0), `na wissen: ${t} leeg (behalve de andere school)`);
ok((await q('select count(*)::int n from prive.leerling_apparaten'))[0].n === 0, 'na wissen: apparaten weg');
// automatisch wissen na de bewaartermijn
await q("update public.scholen set wissen_op = current_date where id = $1", [ANDERE]);
await q('select prive.scholen_opruimen()');
ok((await q('select count(*)::int n from public.scholen'))[0].n === 0, 'automatisch gewist op de wisdatum');
ok((await q("select count(*)::int n from public.school_logboek where soort = 'school_gewist_automatisch'"))[0].n === 1, 'automatisch wissen staat in het logboek');

console.log(`schooltest: ${goed} goed, ${fouten} fout`);
process.exit(fouten ? 1 : 0);
