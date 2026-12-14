// Test: platform/tools/school-inrichten.mjs maakt SQL die op de echte migraties werkt, en de codes loggen in.
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';
import { maakInrichting } from '../tools/school-inrichten.mjs';
import { maakGroepen } from '../tools/groep-toevoegen.mjs';

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const { pg, q, db } = await maakDb();
const deps = { db, nu: () => new Date('2026-12-09T12:00:00Z'), async wie() { return null; }, cfg: { origins: ['https://rekenenopniveau.nl'] } };
const F = schoolHandler(deps);
async function roep(body) {
  const r = await F(new Request('https://x.supabase.co/functions/v1/school?app=rekenen', { method: 'POST', headers: { origin: 'https://rekenenopniveau.nl', 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': '10.9.0.1' }, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
}
const opties = { school: 'Testschool De Uil', prefix: 'tu', bestuur: 'Stichting Proef', groepen: 'Groep 3A, Groep 3B, Groep 8B', aantal: 30, apps: 'rekenen', eind: '2027-03-31' };
const { sql, codes } = await maakInrichting(opties);
ok(!/[A-Z]{2}-[A-Z0-9]{5}-[A-Z0-9]{5}/.test(sql), 'de SQL bevat geen enkele code, alleen hashes');
await pg.exec(sql);
ok((await q('select count(*)::int n from public.leerlingen'))[0].n === 90, '3 groepen x 30 leerlingen');
ok((await q("select groep from public.klassen where naam = 'Groep 8B'"))[0].groep === 'groep 8', 'leerjaar uit de groepsnaam');
let r = await roep({ actie: 'activeer', code: codes.groepen[0].leerlingen[4].code });
ok(r.ok && r.nr === 5, 'leerling logt in met kaartje nr 5');
r = await roep({ actie: 'overzicht', docentcode: codes.groepen[1].docentcode });
ok(r.ok && r.klassen.length === 1 && r.klassen[0] === 'Groep 3B', 'docentcode ziet alleen de eigen groep');
r = await roep({ actie: 'overzicht', kwaliteitscode: codes.kwaliteitscode });
ok(r.ok && r.klassen.length === 3, 'kwaliteitscode ziet alle groepen');
r = await roep({ actie: 'bestuur', bestuurscode: codes.bestuurscode });
ok(r.ok && r.bestuur.scholen.length === 1, 'bestuurscode ziet de school');
let dubbel = false; try { await pg.exec((await maakInrichting(opties)).sql); } catch { dubbel = true; await pg.exec('rollback'); }
ok(dubbel, 'tweede keer inrichten met dezelfde schoolletters stopt');
ok((await q('select count(*)::int n from public.leerlingen'))[0].n === 90, 'en verandert dan niets');
let fout = false; try { await maakInrichting({ ...opties, groepen: 'Kleuters' }); } catch { fout = true; }
ok(fout, 'groep zonder groepsnummer wordt geweigerd');
// groep toevoegen aan een bestaande school (plusgroep)
const plus = await maakGroepen({ prefix: 'tu', groepen: 'Plusgroep 1S groep 7-8', aantal: 20 });
ok(!/[A-Z]{2}-[A-Z0-9]{5}-[A-Z0-9]{5}/.test(plus.sql), 'groep toevoegen: SQL zonder codes');
await pg.exec(plus.sql);
ok((await q('select count(*)::int n from public.leerlingen'))[0].n === 110, 'groep toevoegen: 20 kaartjes erbij');
ok((await q("select groep from public.klassen where naam = 'Plusgroep 1S groep 7-8'"))[0].groep === 'groep 7', 'groep toevoegen: leerjaar uit de naam');
r = await roep({ actie: 'activeer', code: plus.codes.groepen[0].leerlingen[2].code });
ok(r.ok && r.nr === 3, 'groep toevoegen: kaartje nr 3 logt in');
r = await roep({ actie: 'overzicht', docentcode: plus.codes.groepen[0].docentcode });
ok(r.ok && r.klassen.length === 1 && r.klassen[0] === 'Plusgroep 1S groep 7-8', 'groep toevoegen: eigen docentcode ziet alleen de plusgroep');
r = await roep({ actie: 'overzicht', kwaliteitscode: codes.kwaliteitscode });
ok(r.ok && r.klassen.length === 4, 'groep toevoegen: kwaliteitscode ziet de plusgroep ook');
dubbel = false; try { await pg.exec((await maakGroepen({ prefix: 'tu', groepen: 'Plusgroep 1S groep 7-8', aantal: 20 })).sql); } catch { dubbel = true; await pg.exec('rollback'); }
ok(dubbel, 'groep toevoegen: dezelfde groep twee keer stopt');
let geen = false; try { await pg.exec((await maakGroepen({ prefix: 'zz', groepen: 'Groep 5', aantal: 5 })).sql); } catch { geen = true; await pg.exec('rollback'); }
ok(geen, 'groep toevoegen: onbekende school stopt');
ok((await q('select count(*)::int n from public.leerlingen'))[0].n === 110, 'groep toevoegen: na een fout niets veranderd');
console.log(`\ninrichttest: ${goed} goed${fouten ? ', ' + fouten + ' fout' : ''}`);
process.exit(fouten ? 1 : 0);
