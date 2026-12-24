// Test kerndoelenkaart per school (kerndoelen-advies 24-12, punt 1): telling per groep over alle apps, alleen opgeteld,
// en kleine aantallen niet terug te rekenen (keuring 16). Draaien: node platform/tests/kerndoelkaarttest.mjs
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';
import { kerndoelTelling, geoefend, schooljaarStart, KD_MIN } from '../supabase/functions/_shared/kerndoeltelling.js';
import { maakInrichting } from '../tools/school-inrichten.mjs';
import KAART from '../supabase/functions/_shared/kerndoelkaart.json' with { type: 'json' };

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const NU = new Date('2026-12-24T12:00:00Z'), VANAF = schooljaarStart(NU);

// 1. eenheid: codeformaat en de telling zelf
ok(Object.keys(KAART.codes).every(c => /^(NL|RW|BU|DG|MM|MN|EN|KC|BS)-(PO|VO)-\d{1,2}[A-Z]$/.test(c)), 'alle kerndoelen in één codeformaat (LG-PO|VO-nrX)');
ok(Object.values(KAART.app).every(per => Object.values(per).every(cs => cs.every(c => KAART.codes[c]))), 'elke gekoppelde code staat in de lijst met kerndoelen');
ok(Object.values(KAART.codes).every(v => v.t), 'elk kerndoel heeft een tekst');
ok(!JSON.stringify(KAART.app.verkeer || {}).includes('"PO-35"'), 'oude kerndoelnummers van Verkeer (2006) tellen niet mee');
ok(schooljaarStart(NU) === Date.UTC(2026, 7, 1) && schooljaarStart(new Date('2027-03-01')) === Date.UTC(2026, 7, 1), 'schooljaar begint op 1 augustus');
const ldR = Object.keys(KAART.app.rekenen)[0], codeR = KAART.app.rekenen[ldR][0];
ok(geoefend('rekenen', { ld: { [ldR]: { n: 3, l: +NU } } }, VANAF).includes(ldR), 'geoefend leerdoel telt');
ok(!geoefend('rekenen', { ld: { [ldR]: { n: 3, l: VANAF - 864e5 } } }, VANAF).length, 'vorig schooljaar telt niet');
ok(!geoefend('rekenen', { ld: { [ldR]: { n: 0 } } }, VANAF).length, 'leerdoel zonder pogingen telt niet');
const setT = Object.keys(KAART.app.topo)[0];
ok(geoefend('topo', { best: { [setT + ':kaart']: 80 } }, VANAF).includes(setT), 'Topo: geoefende set telt');

// kleine aantallen: klas van y leerlingen, x geoefend
const maakRijen = (klas, y, x) => Array.from({ length: y }, (_, i) => ({ leerling_id: klas + i, klas_id: klas, app: 'rekenen', staat: i < x ? { ld: { [ldR]: { n: 2, l: +NU } } } : { ld: {} } }));
const cel = (y, x) => { const t = kerndoelTelling(maakRijen('k', y, x), [{ id: 'k', naam: 'Groep 5', groep: 'groep 5' }], NU); return t.groepen[0]; };
ok(cel(4, 4).klein && cel(4, 4).cel === undefined && cel(4, 4).totaal === undefined, 'groep van 4: hele kolom leeg en geen groepstotaal');
ok(cel(5, 0).cel[codeR] === 0 && cel(5, 0).totaal === 5, 'x = 0 staat er gewoon');
ok(cel(20, 3).cel[codeR] === 'w', '3 van 20: "minder dan 5", geen getal');
ok(cel(20, 17).cel[codeR] === 'b', '17 van 20: "bijna allemaal", geen getal (20 - 17 = 3 terug te rekenen)');
ok(cel(20, 10).cel[codeR] === 10, '10 van 20: getal');
ok(cel(9, 5).cel[codeR] === 'b', '5 van 9: niet als getal (9 - 5 = 4)');
// geen enkel getal x met x>0 waarbij x of y-x onder de grens zit, over alle y en x
let lek = 0;
for (let y = 1; y <= 32; y++) for (let x = 0; x <= y; x++) { const g = cel(y, x); if (g.klein) { if (y >= KD_MIN || g.cel) lek++; continue; }
  const v = g.cel[codeR]; if (typeof v === 'number' && v > 0 && (v < KD_MIN || y - v < KD_MIN)) lek++; if (typeof v === 'number' && v !== x) lek++; }
ok(lek === 0, 'over alle groepsgroottes en aantallen: geen klein aantal terug te rekenen (' + lek + ' fout)');
ok(!JSON.stringify(cel(20, 10)).match(/leerling_id|k0|nummer/), 'geen leerling-id in de uitkomst');

// 2. via de server: kwaliteitscode ziet alle groepen, docentcode alleen de eigen groep
const { pg, q, db } = await maakDb();
const deps = { db, nu: () => NU, async wie() { return null; }, cfg: { origins: ['https://rekenenopniveau.nl'] } };
const F = schoolHandler(deps);
async function roep(body) {
  const r = await F(new Request('https://x.supabase.co/functions/v1/school?app=rekenen', { method: 'POST', headers: { origin: 'https://rekenenopniveau.nl', 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': '10.0.0.' + (1 + Math.floor(Math.random() * 200)) }, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
}
const { sql, codes } = await maakInrichting({ school: 'Testschool De Uil', prefix: 'tu', bestuur: 'Stichting Proef', groepen: 'Groep 5A, Groep 6A', aantal: 12, apps: 'rekenen,taal,topo', eind: '2027-03-31' });
await pg.exec(sql);
const ll = await q("select l.id, k.naam from public.leerlingen l join public.klassen k on k.id = l.klas_id order by k.naam, l.nummer");
const ldT = Object.keys(KAART.app.taal)[0], codeT = KAART.app.taal[ldT][0];
let i = 0;
for (const l of ll.filter(x => x.naam === 'Groep 5A')) {   // 12 leerlingen: 8 rekenen, 12 taal, 2 topo
  if (i < 8) await q('insert into public.leerling_voortgang(leerling_id, app, staat) values ($1, $2, $3)', [l.id, 'rekenen', JSON.stringify({ ld: { [ldR]: { n: 4, l: +NU } } })]);
  await q('insert into public.leerling_voortgang(leerling_id, app, staat) values ($1, $2, $3)', [l.id, 'taal', JSON.stringify({ ld: { [ldT]: { n: 1, l: +NU } } })]);
  if (i < 2) await q('insert into public.leerling_voortgang(leerling_id, app, staat) values ($1, $2, $3)', [l.id, 'topo', JSON.stringify({ best: { [setT + ':kaart']: 90 } })]);
  i++;
}
let r = await roep({ actie: 'kerndoelkaart', kwaliteitscode: codes.kwaliteitscode });
ok(r.ok && r.groepen.length === 2, 'kwaliteitscode: kaart met alle groepen');
const g5 = r.groepen.find(g => g.naam === 'Groep 5A'), g6 = r.groepen.find(g => g.naam === 'Groep 6A');
ok(g5 && g5.totaal === 12, 'groep 5A: 12 leerlingen');
ok(g5.cel[codeR] === 'b', 'rekenen 8 van 12: geen getal (12 - 8 = 4), "bijna allemaal"');
ok(g5.cel[codeT] === 'b', 'taal 12 van 12: "bijna allemaal"');
const codeTopo = KAART.app.topo[setT][0];
ok(g5.cel[codeTopo] === 'w', 'topo 2 van 12: "minder dan 5"');
ok(g6.totaal === 12 && Object.values(g6.cel).every(v => v === 0), 'groep 6A: nog niets geoefend');
ok(r.kerndoelen[codeR] && r.kerndoelen[codeR].t && r.leergebieden.RW && r.wet.includes('NL'), 'kaart heeft teksten, leergebieden en wat al wet is');
ok(!JSON.stringify(r).match(/"leerling_id"|"Nummer"|"Naam"|"staat"/), 'geen leerlinggegevens in het antwoord');
r = await roep({ actie: 'kerndoelkaart', docentcode: codes.groepen[1].docentcode });
ok(r.ok && r.groepen.length === 1 && r.groepen[0].naam === 'Groep 6A', 'docentcode: alleen de eigen groep');

console.log(fouten ? `${fouten} fout(en), ${goed} goed` : `kerndoelkaarttest: alles goed (${goed})`);
process.exit(fouten ? 1 : 0);
