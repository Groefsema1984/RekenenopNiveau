// Test: scholen met codes in plaats van e-mailadressen (docentcode per groep, kwaliteitscode per school, bestuurscode)
// en het kwaliteitsdashboard. Echte Postgres (PGlite) met de echte migraties en de echte serverlogica.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/schoolcodetest.mjs
import { maakDb } from './testdb.mjs';
import { schoolHandler, MIN_GROEP, maandagNL } from '../supabase/functions/_shared/school.js';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const { q, db } = await maakDb();
let NU = new Date('2026-12-08T12:00:00Z');
const tokens = {};
const deps = { db, nu: () => NU, async wie(t) { return tokens[t] || null; }, cfg: { origins: ['https://rekenenopniveau.nl'], emailSleutel: 'test-sleutel-1234567890' } };
const F = schoolHandler(deps);
async function roep(body, { token, ipadres = '10.2.0.1', app = 'rekenen' } = {}) {
  const h = { origin: 'https://rekenenopniveau.nl', 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': ipadres };
  if (token) h.authorization = 'Bearer ' + token;
  const r = await F(new Request('https://x.supabase.co/functions/v1/school?app=' + app, { method: 'POST', headers: h, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
}
const sanderId = (await q("insert into auth.users(email) values ('sander@op-niveau.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [sanderId]);
tokens.sander = { id: sanderId, email: 'sander@op-niveau.nl', aal: 'aal2' };
const ouderId = (await q("insert into auth.users(email) values ('o@thuis.nl') returning id"))[0].id;
tokens.ouder = { id: ouderId, email: 'o@thuis.nl', aal: 'aal1' };

// ---------- bestuur en school aanmaken, zonder e-mailadres ----------
let r = await roep({ actie: 'bestuur_maken', naam: 'Stichting Test' }, { token: 'sander' });
ok(r.ok && /^BS-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(r.bestuurscode), 'bestuur gemaakt met bestuurscode');
const BESTUUR = r.bestuur.id, BCODE = r.bestuurscode;
r = await roep({ actie: 'school_maken', naam: 'Kindcentrum Test', apps: ['rekenen'], prefix: 'ku', bestuur: BESTUUR, eind: '2027-03-31' }, { token: 'sander' });
ok(r.ok && r.school.prefix === 'KU', 'school gemaakt zonder e-mailadres, met schoolletters KU');
const SCHOOL = r.school.id;
r = await roep({ actie: 'school_maken', naam: 'Kleine School', apps: ['rekenen'], prefix: 'KL', bestuur: BESTUUR }, { token: 'sander' });
const KLEIN = r.school.id;
ok((await roep({ actie: 'school_maken', naam: 'Dubbel', apps: ['rekenen'], prefix: 'KU' }, { token: 'sander' })).http >= 400, 'schoolletters zijn uniek');
ok((await roep({ actie: 'school_inrichten', school: SCHOOL, klassen: [{ naam: 'Groep 5A', groep: 'groep 5' }], leerlingen: 3 }, { token: 'ouder' })).http === 403, 'inrichten alleen door Op Niveau-beheer');

r = await roep({ actie: 'school_inrichten', school: SCHOOL, klassen: [{ naam: 'Groep 5A', groep: 'groep 5' }, { naam: 'Groep 6A', groep: 'groep 6' }], leerlingen: 6 }, { token: 'sander' });
ok(r.ok && r.groepen.length === 2 && r.groepen[0].leerlingen.length === 6, 'school ingericht: 2 groepen met 6 kaartjes');
ok(/^KU-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(r.groepen[0].leerlingen[0].code) && /^KU-/.test(r.groepen[0].docentcode) && /^KU-/.test(r.kwaliteitscode), 'alle codes beginnen met KU-');
const G5 = r.groepen[0], G6 = r.groepen[1], KCODE = r.kwaliteitscode;
const opgeslagen = JSON.stringify(await q('select * from prive.school_codes')) + JSON.stringify(await q('select * from public.leerlingen'));
ok(![G5.docentcode, KCODE, G5.leerlingen[0].code].some(c => opgeslagen.includes(c.replace(/-/g, '')) || opgeslagen.includes(c)), 'codes staan alleen als hash in de database');
await roep({ actie: 'school_inrichten', school: KLEIN, klassen: [{ naam: 'Groep 8', groep: 'groep 8' }], leerlingen: 2 }, { token: 'sander' });

// ---------- leerlingen loggen in met hun kaartje en oefenen ----------
async function leerling(code, sam, events) {
  const a = await roep({ actie: 'activeer', code });
  ok(a.ok && a.nr >= 1 && a.klas && a.prefix === 'KU', 'leerling logt in met kaartje ' + code.slice(0, 3) + '…');
  const s = await roep({ actie: 'sync2', id: a.id, code: a.code, staat: { niv: sam['Huidig niveau'], upd: 1 }, samenvatting: sam, events });
  ok(s.ok, 'oefenen wordt opgeslagen');
  return a;
}
const sam = (niv, start, g, v, m, b, min) => ({ 'Huidig niveau': niv, 'Startniveau': start, 'Getallen %': g, 'Verhoudingen %': v, 'Meten en meetkunde %': m, 'Verbanden %': b, 'Oefentijd 4 weken (min)': min, 'Zeker én fout (open)': 1, 'Toetsen geslaagd': niv - start });
const t = d => +new Date(d);
for (let i = 0; i < 5; i++) await leerling(G5.leerlingen[i].code, sam(4, 3, 80, 60 + i, 75, 50, 160), [
  { eid: 'i' + i, t: 'toets', soort: 'Instaptoets', niveau: 3, totaal: 50, tijd: t('2026-09-10') },
  { eid: 'v' + i, t: 'toets', soort: 'Voormeting', niveau: 3, totaal: 40 + i * 3, tijd: t('2026-09-11') },
  { eid: 'n' + i, t: 'toets', geslaagd: true, niveau: 3, totaal: 85, tijd: t('2026-10-20') },
  { eid: 'm' + i, t: 'toets', soort: 'Nameting', niveau: 3, totaal: 52 + i * 3, tijd: t('2026-12-01') },
  { eid: 'f' + i, t: 'fout', misc: 'Breuken: teller, noemer en het geheel', opgave: 'x', tijd: t('2026-12-02') }]);
const a6 = await leerling(G6.leerlingen[0].code, sam(4, 4, 30, 30, 30, 30, 20), [{ eid: 's1', t: 'signaal', soort: 'vastgelopen', niveau: 4, tijd: t('2026-12-07') }]);
ok((await roep({ actie: 'activeer', code: 'KU-AAAAA-BBBBB' })).http === 400, 'fout kaartje: geweigerd');

// ---------- docentcode: alleen de eigen groep ----------
r = await roep({ actie: 'overzicht', docentcode: G5.docentcode });
ok(r.ok && r.klassen.length === 1 && r.klassen[0] === 'Groep 5A' && r.leerlingen.length === 6, 'docentcode groep 5A ziet alleen groep 5A');
ok(r.leerlingen.every(l => /^Nr \d+$/.test(l.Naam)), 'leerkracht ziet nummers, geen namen');
ok(r.pilot && r.pilot.prefix === 'KU', 'overzicht vertelt de schoolletters (voor kaartjes)');
ok(r.pilot.eind === '2027-03-31' && r.pilot.wissen_op === '', 'overzicht vertelt einddatum en (lege) wisdatum');
ok((await roep({ actie: 'leerling', docentcode: G5.docentcode, id: a6.id })).http === 403, 'docent ziet geen leerling uit een andere groep');
ok((await roep({ actie: 'kwaliteit', docentcode: G5.docentcode })).http === 403, 'docentcode opent het kwaliteitsdashboard niet');
r = await roep({ actie: 'klasinstelling', docentcode: G5.docentcode, klas: 'Groep 5A', max: 6 });
ok(r.ok && r.klasinst.max === 6, 'docent past instelling van de eigen groep aan');
ok((await roep({ actie: 'examencode', docentcode: G5.docentcode })).http === 400, 'examencode alleen in Typen, niet in Rekenen');
ok((await roep({ actie: 'examencode', docentcode: G5.docentcode }, { app: 'typen' })).http === 403, 'examencode: school zonder Typen kan er geen maken');
await db.q("update public.scholen set apps = array_append(apps, 'typen') where naam = 'Kindcentrum Test'");
r = await roep({ actie: 'examencode', docentcode: G5.docentcode }, { app: 'typen' });
ok(r.ok && /^[A-Z2-9]{6}$/.test(r.examencode), 'docent maakt met de docentcode een examencode voor de eigen groep');
await db.q("update public.scholen set apps = array_remove(apps, 'typen') where naam = 'Kindcentrum Test'");
ok((await roep({ actie: 'examencode', kwaliteitscode: KCODE }, { app: 'typen' })).http === 403, 'met de kwaliteitscode kan geen examencode gemaakt worden');
r = await roep({ actie: 'extracode', docentcode: G5.docentcode, groep: 5 });
ok(r.ok && r.nr === 7 && /^KU-/.test(r.code), 'docent maakt een extra kaartje (nummer 7)');
r = await roep({ actie: 'codes', docentcode: G5.docentcode });
ok(r.ok && r.codes.length === 7 && r.codes.every(c => c.code === '') && r.opPapier, 'kaartjesoverzicht zonder codes (die staan alleen op papier)');
ok((await roep({ actie: 'overzicht', docentcode: 'KU-ZZZZZ-ZZZZZ' })).http === 403, 'foute docentcode: geweigerd');

// ---------- kwaliteitscode: hele school, alleen lezen ----------
r = await roep({ actie: 'overzicht', kwaliteitscode: KCODE });
ok(r.ok && r.klassen.length === 2, 'kwaliteitscode ziet alle groepen');
ok((await roep({ actie: 'klasinstelling', kwaliteitscode: KCODE, klas: 'Groep 5A', max: 3 })).http === 403, 'kwaliteitscode wijzigt niets');
r = await roep({ actie: 'kwaliteit', kwaliteitscode: KCODE });
ok(r.ok && r.school.naam === 'Kindcentrum Test' && r.groepen.length === 2 && r.leerlingen.length === 13, 'kwaliteitsdashboard: school, groepen en leerlingen');
ok(r.school.eind === '2027-03-31' && r.school.wissen_op === '', 'kwaliteitsdashboard: einddatum en wisdatum (voor het seintje vooraf)');
const g5 = r.groepen.find(g => g.naam === 'Groep 5A');
ok(g5.n === 7 && g5.actief === 5 && g5.minWeek === 40, 'groep 5A: 7 leerlingen, 5 actief, 40 min per week');
ok(g5.beheersing.G === 100 && g5.beheersing.B === 0, 'beheersing per domein (70% of meer)');
ok(g5.effect && g5.effect.n === 5 && g5.effect.voor === 46 && g5.effect.na === 58 && g5.effect.d > 0, 'voor- en nameting per groep met effectgrootte');
ok(g5.verwacht === 3.3 && g5.niveau >= 4 && g5.niveau < 5, 'gemiddeld niveau en verwacht niveau voor groep 5 in december');
ok(r.maanden.join() === 'sep,okt,nov,dec' && g5.verloop.length === 4 && g5.verloop[0] === 3 && g5.verloop[1] === 4, 'verloop per maand uit instaptoets en niveautoets');
const l6 = r.leerlingen.find(l => l.groep === 'Groep 6A' && l.nr === 1);
ok(l6.signalen.includes('Vastgelopen: noodrem ingezet'), 'signaal vastgelopen bij de leerling');
ok(r.leerlingen.filter(l => l.signalen.includes('Nog niet ingelogd')).length === 7, 'leerlingen zonder inlog krijgen een signaal');
ok(r.denkfouten[0].naam.startsWith('Breuken') && r.denkfouten[0].aantal === 5 && r.denkfouten[0].groepen[0] === 'Groep 5A', 'denkfouten schoolbreed met groep');
ok(!JSON.stringify(r).match(/"naam":"Nr|code_hash|"id":"/), 'kwaliteitsdashboard bevat geen namen, codes of leerling-ID’s');
r = await roep({ actie: 'export', kwaliteitscode: KCODE });
ok(r.ok && r.export.leerlingen.length === 13, 'directie kan alle gegevens van de school downloaden');
ok((await roep({ actie: 'export', docentcode: G5.docentcode })).http === 403, 'docent kan niet de hele school downloaden');

// ---------- bestuurscode: alleen totalen ----------
r = await roep({ actie: 'bestuur', bestuurscode: BCODE });
ok(r.ok && r.bestuur.scholen.length === 2, 'bestuur ziet beide scholen');
const sk = r.bestuur.scholen.find(s => s.naam === 'Kindcentrum Test'), kl = r.bestuur.scholen.find(s => s.naam === 'Kleine School');
ok(sk.leerlingen === 13 && sk.actief === 6 && sk.beheersing.G !== null, 'bestuur: totalen van een school');
ok(kl.leerlingen === 2 && kl.actief === null && kl.beheersing.G === null && MIN_GROEP === 5, 'bestuur: geen cijfers bij minder dan 5 leerlingen');
ok(!('groepen' in r) && !('leerlingen' in r) && !JSON.stringify(r).includes('Groep 5A'), 'bestuur ziet geen groepen of leerlingen');
ok((await roep({ actie: 'kwaliteit', bestuurscode: BCODE })).http === 403, 'bestuurscode opent niets anders');
ok((await roep({ actie: 'bestuur', bestuurscode: 'BS-AAAAA-AAAAA' })).http === 403, 'foute bestuurscode: geweigerd');

// ---------- codes vernieuwen ----------
r = await roep({ actie: 'codes_vernieuwen', school: SCHOOL }, { token: 'sander' });
ok(r.ok && r.kwaliteitscode !== KCODE, 'nieuwe kwaliteitscode');
ok((await roep({ actie: 'kwaliteit', kwaliteitscode: KCODE })).http === 403, 'oude kwaliteitscode werkt niet meer');
ok((await roep({ actie: 'kwaliteit', kwaliteitscode: r.kwaliteitscode })).ok, 'nieuwe kwaliteitscode werkt');

const KCODE2 = r.kwaliteitscode;
// ---------- leerlingdossier: alle vakken per leerlingnummer ----------
{
  const a = await roep({ actie: 'activeer', code: G5.leerlingen[5].code });
  await roep({ actie: 'sync2', id: a.id, code: a.code, staat: { niv: 6, upd: 1 }, vak: { n: 6, p: 55, d: [60, 50, 55, 55], od: 4, naam: 'Piet' } });
  let x = await roep({ actie: 'dossier', docentcode: G5.docentcode });
  const nr6 = (x.leerlingen || []).find(l => l.nummer === 6);
  ok(x.ok && x.klassen.length === 1 && x.leerlingen.every(l => l.klas === 'Groep 5A') && nr6 && nr6.vakken.rekenen.n === 6 && nr6.vakken.rekenen.od === 4, 'dossier met docentcode: eigen groep, vakken per leerlingnummer');
  ok(!JSON.stringify(x).includes('Piet') && !('naam' in nr6), 'dossier zonder namen');
  x = await roep({ actie: 'dossier', kwaliteitscode: KCODE2 });
  ok(x.ok && x.klassen.length === 2 && x.leerlingen.some(l => l.klas === 'Groep 6A'), 'dossier met kwaliteitscode: alle groepen');
  // momentopnamen per week + ijkmomenten
  const wk = maandagNL(NU);
  const vorig = new Date(wk + 'T12:00:00Z'); vorig.setUTCDate(vorig.getUTCDate() - 7);
  const vw = vorig.toISOString().slice(0, 10);
  ok(new Date(wk + 'T12:00:00Z').getUTCDay() === 1, 'week begint op maandag');
  x = await roep({ actie: 'dossier', docentcode: G5.docentcode, weken: [vw, wk, 'onzin'] });
  const h6 = (x.leerlingen || []).find(l => l.nummer === 6).hist || {};
  ok(x.week === wk && h6[wk] && h6[wk].rekenen[0] === 6 && h6[wk].rekenen[1] === 55 && !h6[vw], 'momentopname van deze week, niets in de week ervoor');
  ok(x.ijkmomenten.length === 3 && !x.ijkEigen, 'zonder keuze: drie standaard-ijkmomenten');
  ok((await roep({ actie: 'ijkmomenten', docentcode: G5.docentcode, ijkmomenten: [] })).http === 403, 'leerkracht kan ijkmomenten niet wijzigen');
  x = await roep({ actie: 'ijkmomenten', kwaliteitscode: KCODE2, ijkmomenten: [{ titel: 'Na de herfst<b>', datum: '2026-11-02' }, { titel: 'Start', datum: '2026-09-07' }, { titel: 'Fout', datum: '2026-13-45' }] });
  ok(x.ok && x.ijkEigen && x.ijkmomenten.length === 2 && x.ijkmomenten[0].titel === 'Start' && x.ijkmomenten[1].titel === 'Na de herfstb', 'schoolleiding kiest ijkmomenten (opgeschoond, op volgorde)');
  x = await roep({ actie: 'dossier', docentcode: G5.docentcode });
  ok(x.ijkEigen && x.ijkmomenten.length === 2, 'leerkracht ziet de ijkmomenten van de school');
}
// ---------- rem op raden ----------
let laatste;
for (let i = 0; i < 101; i++) laatste = await roep({ actie: 'overzicht', docentcode: 'KU-RAAD' + String(i).padStart(5, 'A') }, { ipadres: '10.9.9.9' });
ok(laatste.http === 429, 'na 100 foute codes vanaf één adres: even wachten');
ok((await roep({ actie: 'overzicht', docentcode: G6.docentcode }, { ipadres: '10.9.9.8' })).ok, 'ander adres kan gewoon inloggen');

// ---------- schoolleiding vervangt zelf de kwaliteitscode (noodknop) ----------
{ const nu = (await roep({ actie: 'codes_vernieuwen', school: SCHOOL }, { token: 'sander' })).kwaliteitscode;
  ok((await roep({ actie: 'kwaliteitscode_vervangen', kwaliteitscode: nu })).http === 400, 'vervangen vraagt een bevestiging');
  ok((await roep({ actie: 'kwaliteitscode_vervangen', docentcode: G5.docentcode, bevestig: 'VERVANG' })).http === 403, 'docentcode kan de kwaliteitscode niet vervangen');
  const v = await roep({ actie: 'kwaliteitscode_vervangen', kwaliteitscode: nu, bevestig: 'VERVANG' });
  ok(v.ok && /^KU-/.test(v.kwaliteitscode) && v.kwaliteitscode !== nu, 'schoolleiding krijgt een nieuwe kwaliteitscode');
  ok((await roep({ actie: 'kwaliteit', kwaliteitscode: nu })).http === 403, 'oude kwaliteitscode werkt direct niet meer');
  ok((await roep({ actie: 'kwaliteit', kwaliteitscode: v.kwaliteitscode })).ok, 'nieuwe kwaliteitscode werkt');
  ok((await q("select count(*)::int n from prive.school_codes where soort = 'kwaliteit' and school_id = (select id from public.scholen where prefix = 'KU')"))[0].n === 1, 'er is steeds maar één kwaliteitscode'); }

// ---------- wissen: het bestuur gaat mee als de laatste school weg is ----------
await q("update public.scholen set wissen_op = current_date where naam = 'Kleine School'");
await q('select prive.scholen_opruimen()');
ok((await q('select count(*)::int n from public.besturen'))[0].n === 1, 'wisdatum: school gewist, bestuur blijft zolang er nog een school is');
ok((await roep({ actie: 'bestuur', bestuurscode: BCODE })).bestuur.scholen.length === 1, 'bestuur ziet daarna alleen de overgebleven school');
await q("update public.scholen set wissen_op = current_date where naam = 'Kindcentrum Test'");
await q('select prive.scholen_opruimen()');
ok((await q('select count(*)::int n from public.besturen'))[0].n === 0, 'wisdatum: laatste school gewist, bestuur ook weg');
ok((await roep({ actie: 'bestuur', bestuurscode: BCODE })).http === 403, 'bestuurscode werkt daarna niet meer');
ok((await q('select count(*)::int n from prive.school_codes'))[0].n === 0, 'alle codes weg');

console.log(fouten ? `\n${fouten} fout(en), ${goed} goed` : `\nschoolcodetest: ${goed} controles goed`);
process.exit(fouten ? 1 : 0);
