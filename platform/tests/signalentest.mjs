// Gedeelde docentweergave: de drie docentsignalen per vak (vastgelopen, zeker-fout, herhalen te laat) komen uit de
// samenvatting van elk vak in het dossier van de leerkracht. Alleen vaste getallen; namen en andere sleutels vallen weg.
// Draaien: npm install --no-save @electric-sql/pglite@0.2.17 && node platform/tests/signalentest.mjs
import { maakDb } from './testdb.mjs';
import { schoolHandler, signalenUit } from '../supabase/functions/_shared/school.js';
let fouten = 0; const ok = (v, t) => { console.log((v ? '✓ ' : '✗ ') + t); if (!v) fouten++; };
const { q, db } = await maakDb();
const beheer = (await q("insert into auth.users(email) values ('b@x.nl') returning id"))[0].id;
await q('insert into public.beheerders(user_id) values ($1)', [beheer]);
let ip = 1;
const F = schoolHandler({ db, nu: () => new Date(), async wie(t) { return t === 'beheer' ? { id: beheer, email: 'b@x.nl', aal: 'aal2' } : null; }, cfg: { origins: ['https://x'] } });
const roep = async (body, token, app = 'rekenen') => (await F(new Request('https://x/functions/v1/school?app=' + app, { method: 'POST', headers: Object.assign({ 'content-type': 'text/plain', origin: 'https://x', 'x-forwarded-for': '10.9.0.' + (ip++) }, token ? { authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) }))).json();
// 1. de filter zelf
ok(JSON.stringify(signalenUit({ 'Vastgelopen': 1, 'Zeker én fout (open)': 2, 'Herhalen te laat': 3, 'Naam': 'Piet', 'Oefentijd totaal (min)': 40 })) === '{"v":1,"z":2,"h":3}', 'alleen de drie signalen, geen naam of andere kolommen');
ok(JSON.stringify(signalenUit({ 'Terugval (open)': 4, 'Op examenniveau (0/1)': 1 })) === '{"t":4,"e":1}', 'Verkeer: terugval is een eigen signaal, examenniveau gaat mee');
ok(JSON.stringify(signalenUit({ 'Diploma in de klas': 1, 'Diploma in de klas (apm)': 182 })) === '{"d":1}', 'Typen: alleen diploma in de klas gaat mee, apm niet');
ok(signalenUit({ 'Vastgelopen': '' }) === null && signalenUit(null) === null && signalenUit([1]) === null, 'leeg of geen object: geen signalen');
ok(signalenUit({ 'Herhalen te laat': 1e6 }).h === 999 && signalenUit({ 'Vastgelopen': -3 }).v === 0, 'getallen begrensd 0-999');
// 2. van sync tot dossier
const b = await roep({ actie: 'bestuur_maken', naam: 'Stichting S' }, 'beheer');
const s = await roep({ actie: 'school_maken', naam: 'Testschool', apps: ['rekenen', 'verkeer'], prefix: 'TS', bestuur: b.bestuur.id }, 'beheer');
const inr = await roep({ actie: 'school_inrichten', school: s.school.id, klassen: [{ naam: 'Groep 7A', groep: 'groep 7' }], leerlingen: 3 }, 'beheer');
const kaart = inr.groepen[0].leerlingen;
const rek = await roep({ actie: 'activeer', code: kaart[0].code }, null, 'rekenen');
ok(rek.ok && rek.id && rek.code, 'leerling 1 logt in bij Rekenen');
let r = await roep({ actie: 'sync2', id: rek.id, code: rek.code, staat: { niv: 4, upd: Date.now() }, samenvatting: { 'Huidig niveau': 4, 'Vastgelopen': 1, 'Zeker én fout (open)': 2, 'Herhalen te laat': 0 } }, null, 'rekenen');
ok(r.ok, 'Rekenen: samenvatting met signalen opgeslagen');
const ver = await roep({ actie: 'activeer', code: kaart[1].code }, null, 'verkeer');
ok(ver.ok && ver.id, 'leerling 2 logt in bij Verkeer');
r = await roep({ actie: 'sync2', id: ver.id, code: ver.code, staat: { niv: 2, upd: Date.now() }, samenvatting: { 'Terugval (open)': 0, 'Herhalen te laat': 5, 'Op examenniveau': 1 } }, null, 'verkeer');
ok(r.ok, 'Verkeer: samenvatting zonder vak-dossier opgeslagen');
const dos = await roep({ actie: 'dossier', docentcode: inr.groepen[0].docentcode });
const l1 = dos.leerlingen.find(x => x.nummer === 1), l2 = dos.leerlingen.find(x => x.nummer === 2), l3 = dos.leerlingen.find(x => x.nummer === 3);
ok(l1 && l1.signalen && JSON.stringify(l1.signalen.rekenen) === '{"v":1,"z":2,"h":0}', 'dossier: signalen Rekenen van leerling 1 (' + JSON.stringify(l1 && l1.signalen) + ')');
ok(l2 && l2.signalen && JSON.stringify(l2.signalen.verkeer) === '{"t":0,"h":5,"e":1}', 'dossier: Verkeer verschijnt ook zonder vak-dossier (' + JSON.stringify(l2 && l2.signalen) + ')');
ok(l3 && !l3.signalen, 'leerling zonder oefenen: geen signalen');
ok(!JSON.stringify(dos).includes('Piet'), 'geen namen in het dossier');
console.log(fouten ? fouten + ' fout(en)' : 'signalentest: alles goed'); process.exit(fouten ? 1 : 0);
