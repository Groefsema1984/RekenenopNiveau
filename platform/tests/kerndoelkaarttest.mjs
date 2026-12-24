// Test kerndoelenkaart per school (kerndoelen-advies 24-12, punt 1): telling per groep over alle apps, alleen opgeteld,
// en kleine aantallen niet terug te rekenen (keuring 16). Draaien: node platform/tests/kerndoelkaarttest.mjs
import { maakDb } from './testdb.mjs';
import { schoolHandler } from '../supabase/functions/_shared/school.js';
import { kerndoelTelling, geoefend, schooljaarStart, kdCelWaarde, KD_MIN } from '../supabase/functions/_shared/kerndoeltelling.js';
import { maakInrichting } from '../tools/school-inrichten.mjs';
import KAART from '../supabase/functions/_shared/kerndoelkaart.json' with { type: 'json' };
import { createRequire } from 'node:module';
const { normaal } = createRequire(import.meta.url)('../../tools/kerndoelkaart.js');

let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) goed++; else { fouten++; console.log('✗ ' + t); } };
const NU = new Date('2026-12-24T12:00:00Z'), VANAF = schooljaarStart(NU);

// 1. eenheid: codeformaat en de telling zelf
ok(Object.keys(KAART.codes).every(c => /^(NL|RW|BU|DG|MM|MN|EN|KC|BS)-(PO|VO)-\d{1,2}[A-Z]$/.test(c) || c === 'RW-VO-16'), 'alle kerndoelen in één codeformaat (LG-PO|VO-nrX)');
ok(Object.values(KAART.app).every(per => Object.values(per).every(cs => cs.every(c => KAART.codes[c]))), 'elke gekoppelde code staat in de lijst met kerndoelen');
ok(Object.values(KAART.codes).every(v => v.t), 'elk kerndoel heeft een tekst');
ok(!JSON.stringify(KAART.app.verkeer || {}).includes('"PO-35"'), 'oude kerndoelnummers van Verkeer (2006) tellen niet mee');
ok(normaal('rekenen', 'VO-16') === 'RW-VO-16' && normaal('rekenen', 'PO-12').fout && normaal('taal', 'XYZ').fout && normaal('verkeer', 'VVN') === null && normaal('verkeer', 'PO-35') === null,
  'codes zonder letter (behalve VO-16) en onbekende codes vallen niet stil weg (K12)');
ok(['MM-VO-27A', 'MM-VO-27B', 'MM-PO-25A', 'MM-VO-24C', 'RW-VO-16', 'RW-PO-18B'].every(c => KAART.codes[c]), 'gaten uit het advies staan als rij op de kaart (K11)');
ok(!KAART.codes['MN-PO-31C'] && !KAART.codes['MN-PO-31D'], 'po kent geen MN-31C/31D (K1)');
ok(Object.values(KAART.codes).every(v => v.ld === Object.values(v.apps).reduce((a, b) => a + b, 0)), 'per kerndoel: leerdoelen per app tellen op tot het totaal');
ok(schooljaarStart(NU) === Date.UTC(2026, 7, 1) && schooljaarStart(new Date('2027-03-01')) === Date.UTC(2026, 7, 1), 'schooljaar begint op 1 augustus');
const ldR = Object.keys(KAART.app.rekenen)[0], codeR = KAART.app.rekenen[ldR][0];
ok(geoefend('rekenen', { ld: { [ldR]: { n: 3, l: +NU } } }, VANAF).includes(ldR), 'geoefend leerdoel telt');
ok(!geoefend('rekenen', { ld: { [ldR]: { n: 3, l: VANAF - 864e5 } } }, VANAF).length, 'vorig schooljaar telt niet');
ok(!geoefend('rekenen', { ld: { [ldR]: { n: 0 } } }, VANAF).length, 'leerdoel zonder pogingen telt niet');
ok(!geoefend('rekenen', { ld: { [ldR]: { n: 3 } } }, VANAF).length, 'leerdoel zonder datum telt niet (K13)');
const setT = Object.keys(KAART.app.topo)[0];
ok(geoefend('topo', { best: { [setT + ':kaart']: 80 }, tijd: { '2026-12-20': 300 } }, VANAF).includes(setT), 'Topo: geoefende set telt');
ok(!geoefend('topo', { best: { [setT + ':kaart']: 80 }, tijd: { '2026-06-20': 300 } }, VANAF).length && !geoefend('topo', { best: { [setT + ':kaart']: 80 } }, VANAF).length, 'Topo: niet als de leerling dit schooljaar geen Topo gebruikte (K13)');

// kleine aantallen: klas van y leerlingen, x geoefend
const maakRijen = (klas, y, x) => Array.from({ length: y }, (_, i) => ({ leerling_id: klas + i, klas_id: klas, app: 'rekenen', staat: i < x ? { ld: { [ldR]: { n: 2, l: +NU } } } : { ld: {} } }));
const cel = (y, x) => { const t = kerndoelTelling(maakRijen('k', y, x), [{ id: 'k', naam: 'Groep 5', groep: 'groep 5' }], NU); return t.groepen[0]; };
ok(cel(4, 4).klein && cel(4, 4).cel === undefined && cel(4, 4).totaal === undefined, 'groep van 4: hele kolom leeg en geen groepstotaal');
ok(cel(5, 0).cel[codeR] === 0 && cel(5, 0).totaal === 5, 'x = 0 staat er gewoon');
ok(cel(20, 3).cel[codeR] === 'w', '3 van 20: "minder dan 5", geen getal');
ok(cel(20, 17).cel[codeR] === 'b', '17 van 20: "bijna allemaal", geen getal (20 - 17 = 3 terug te rekenen)');
ok(JSON.stringify(cel(20, 10).cel[codeR]) === '[10,14]' && JSON.stringify(cel(20, 12).cel[codeR]) === '[10,14]', '10 en 12 van 20: dezelfde klasse [10,14], geen getal (K5)');
ok(cel(9, 5).cel[codeR] === 'b', '5 van 9: niet als getal (9 - 5 = 4)');
// over alle groepsgroottes: wat een cel prijsgeeft (alle x die dezelfde cel geven), en wat het verschil tussen twee cellen
// in dezelfde kolom prijsgeeft (K5). Geen cel en geen verschil mag precies een klein aantal (1 tot MIN-1) opleveren.
let lek = 0;
for (let y = 1; y <= 40; y++) {
  if (y < KD_MIN) { const g = cel(y, y); if (!g.klein || g.cel) lek++; continue; }
  const P = new Map();
  for (let x = 0; x <= y; x++) { const k = JSON.stringify(kdCelWaarde(x, y)); if (!P.has(k)) P.set(k, []); P.get(k).push(x); }
  for (const xs of P.values()) if (xs.length === 1) { const x = xs[0]; if (x > 0 && x < y && (x < KD_MIN || y - x < KD_MIN)) lek++; }
  for (const a of P.values()) for (const b of P.values()) {
    const d = new Set(); for (const x1 of a) for (const x2 of b) if (x1 >= x2) d.add(x1 - x2);
    if (d.size === 1) { const v = [...d][0]; if (v > 0 && v < KD_MIN) lek++; }
  }
  for (let x = 0; x <= y; x++) if (JSON.stringify(cel(y, x).cel[codeR]) !== JSON.stringify(kdCelWaarde(x, y))) lek++;
}
ok(lek === 0, 'over alle groepsgroottes: geen klein aantal terug te rekenen, ook niet via het verschil tussen kerndoelen (' + lek + ' fout)');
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
  if (i < 2) await q('insert into public.leerling_voortgang(leerling_id, app, staat) values ($1, $2, $3)', [l.id, 'topo', JSON.stringify({ best: { [setT + ':kaart']: 90 }, tijd: { '2026-12-01': 120 } })]);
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
ok(JSON.stringify(r.geteld) === JSON.stringify(['rekenen', 'taal', 'topo']), 'geteld = de apps van deze school die meetellen (K4)');
const codeN = Object.keys(KAART.codes).find(c => Object.keys(KAART.codes[c].apps).join() === 'natuur');
ok(r.kerndoelen[codeN].apps.includes('natuur') && r.kerndoelen[codeN].ldGeteld === 0 && r.kerndoelen[codeN].ld > 0, 'kerndoel van een app die de school niet heeft: ldGeteld 0, apps zegt welke app (K3)');
ok(r.kerndoelen[codeR].ldGeteld > 0, 'kerndoel van een getelde app: ldGeteld > 0');
const codeV = 'MM-PO-28E';
ok(r.kerndoelen[codeV].apps.join() === 'verkeer' && r.kerndoelen[codeV].ldGeteld === 0, 'Verkeer telt nog niet: apps = verkeer, ldGeteld 0');
r = await roep({ actie: 'kerndoelkaart', docentcode: codes.groepen[1].docentcode });
ok(r.ok && r.groepen.length === 1 && r.groepen[0].naam === 'Groep 6A', 'docentcode: alleen de eigen groep');

console.log(fouten ? `${fouten} fout(en), ${goed} goed` : `kerndoelkaarttest: alles goed (${goed})`);
process.exit(fouten ? 1 : 0);
