// Klaslijst delen met een klascode (Topo op Niveau): maken, ophalen, verlopen, raden afremmen, geen persoonsgegevens.
import { maakDb } from './testdb.mjs';
import { klaslijstHandler, KLASLIJST, nieuweKlascode, klMasterKlopt } from '../supabase/functions/_shared/handlers.js';
let fouten = 0, goed = 0;
const ok = (v, t) => { if (v) { goed++; console.log('✓ ' + t); } else { fouten++; console.log('✗ ' + t); } };
const { q, db } = await maakDb();
let NU = new Date('2026-12-11T09:00:00Z');
const deps = { db, nu: () => NU, cfg: { origins: ['https://topoopniveau.nl'] }, masterKlopt: async c => c === 'geheim' };
const F = klaslijstHandler(deps);
const roep = async (body, ipadres = '10.0.0.1', origin = 'https://topoopniveau.nl') => {
  const r = await F(new Request('https://x.supabase.co/functions/v1/klaslijst', { method: 'POST', headers: { origin, 'content-type': 'text/plain;charset=utf-8', 'x-forwarded-for': ipadres }, body: JSON.stringify(body) }));
  return Object.assign({ http: r.status }, await r.json());
};
const LIJST = { naam: 'Toets provincies  week 51', datum: '2026-12-18', gebied: 'nl', items: ['prov:groningen', 'prov:friesland', 'plaats:nl:assen', 'prov:groningen'] };

// codes
const codes = new Set(Array.from({ length: 2000 }, () => nieuweKlascode()));
ok([...codes].every(c => /^[A-HJKMNP-Z2-9]{6}$/.test(c)), 'klascode: 6 tekens, geen 0/O/1/I/L');
ok(codes.size > 1990, 'klascode: willekeurig');

// maken
const m = await roep({ actie: 'lijst_maken', lijst: LIJST });
ok(m.ok && /^[A-Z2-9]{6}$/.test(m.code), 'maken: geeft een klascode');
ok(Math.round((new Date(m.verloopt) - NU) / 864e5) === 30, 'maken: verloopt na 30 dagen');
const rij = (await q('select * from prive.klaslijsten'))[0];
ok(rij.hash !== m.code && rij.hash.length === 64 && !JSON.stringify(rij).includes(m.code), 'server: bewaart alleen de hash van de code');
ok(rij.items.length === 3 && rij.titel === 'Toets provincies week 51', 'server: dubbele plekken eruit, titel netjes');

// ophalen
const o = await roep({ actie: 'lijst_ophalen', code: m.code.toLowerCase().slice(0, 3) + ' ' + m.code.slice(3) }, '10.0.9.9');
ok(o.ok && o.lijst.code === m.code && o.lijst.naam === 'Toets provincies week 51' && o.lijst.datum === '2026-12-18' && o.lijst.gebied === 'nl', 'ophalen: zelfde lijst, ook met kleine letters en spatie');
ok(JSON.stringify(o.lijst.items) === JSON.stringify(['prov:groningen', 'prov:friesland', 'plaats:nl:assen']), 'ophalen: zelfde plekken in dezelfde volgorde');
ok(Object.keys(o.lijst).sort().join() === 'code,datum,gebied,items,naam,toegang,verloopt', 'ophalen: alleen code, naam, datum, gebied, plekken, toegang en verloopdatum');

// foute invoer bij maken
const fout = async (l, t) => { const r = await roep({ actie: 'lijst_maken', lijst: l }, '10.0.1.' + Math.floor(Math.random() * 200)); ok(!r.ok && r.http === 400, t + ' (' + r.fout + ')'); };
await fout(Object.assign({}, LIJST, { items: [] }), 'maken: zonder plekken geweigerd');
await fout(Object.assign({}, LIJST, { items: ['<script>'] }), 'maken: onbekende plek geweigerd');
await fout(Object.assign({}, LIJST, { gebied: 'mars' }), 'maken: onbekend gebied geweigerd');
await fout(Object.assign({}, LIJST, { naam: '<b>x</b>' }), 'maken: < en > in de titel geweigerd');
await fout(Object.assign({}, LIJST, { items: Array.from({ length: KLASLIJST.MAX_PLEKKEN + 1 }, (_, i) => 'plaats:nl:p' + i) }), `maken: meer dan ${KLASLIJST.MAX_PLEKKEN} plekken geweigerd`);
await fout(Object.assign({}, LIJST, { datum: '18-12-2026' }), 'maken: verkeerde datum geweigerd');
const vreemd = await roep({ actie: 'lijst_maken', lijst: LIJST }, '10.0.0.2', 'https://kwaad.example');
ok(!vreemd.ok && vreemd.http === 403, 'maken: niet vanaf een andere website');

// rem op maken per netwerk
let laatste;
for (let i = 0; i < KLASLIJST.MAKEN_PER_ADRES; i++) laatste = await roep({ actie: 'lijst_maken', lijst: LIJST }, '10.0.2.1');
ok(laatste.ok, `maken: ${KLASLIJST.MAKEN_PER_ADRES} lijsten per uur per netwerk mag`);
laatste = await roep({ actie: 'lijst_maken', lijst: LIJST }, '10.0.2.1');
ok(!laatste.ok && laatste.http === 429, 'maken: daarna afgeremd');

// raden afremmen
let r;
for (let i = 0; i < KLASLIJST.FOUT_PER_ADRES; i++) r = await roep({ actie: 'lijst_ophalen', code: 'ZZZZZ' + (i % 8 + 2) }, '10.0.3.1');
ok(!r.ok && r.http === 404 && /klopt niet/.test(r.fout), 'ophalen: foute code geeft een duidelijke melding');
r = await roep({ actie: 'lijst_ophalen', code: m.code }, '10.0.3.1');
ok(!r.ok && r.http === 429, `ophalen: na ${KLASLIJST.FOUT_PER_ADRES} foute codes is ook de goede code even dicht (raden afgeremd)`);
r = await roep({ actie: 'lijst_ophalen', code: m.code }, '10.0.3.2');
ok(r.ok, 'ophalen: ander netwerk kan gewoon verder');
const goedeKeer = []; for (let i = 0; i < 30; i++) goedeKeer.push((await roep({ actie: 'lijst_ophalen', code: m.code }, '10.0.4.1')).ok);
ok(goedeKeer.every(Boolean), 'ophalen: een hele klas op één schoolnetwerk met de goede code wordt niet afgeremd');

// verlopen + opruimen
NU = new Date(+NU + 31 * 864e5);
r = await roep({ actie: 'lijst_ophalen', code: m.code }, '10.0.5.1');
ok(!r.ok && r.http === 404, 'na 30 dagen: code werkt niet meer');
await roep({ actie: 'lijst_maken', lijst: LIJST }, '10.0.5.2');
ok((await q('select count(*)::int n from prive.klaslijsten'))[0].n === 1, 'na 30 dagen: oude lijsten opgeruimd bij het maken van een nieuwe');

// klastoegang: alleen met de master-code, tot en met de toetsdag, dicht te zetten
NU = new Date('2026-12-24T20:00:00Z');
const KT = Object.assign({}, LIJST, { datum: '2027-01-07' });
r = await roep({ actie: 'lijst_maken', lijst: KT, toegang: true }, '10.0.6.1');
ok(!r.ok && r.http === 403, 'toegang: zonder master-code geweigerd');
r = await roep({ actie: 'lijst_maken', lijst: KT, toegang: true, master: 'fout' }, '10.0.6.1');
ok(!r.ok && r.http === 403, 'toegang: met een foute master-code geweigerd');
const kt = await roep({ actie: 'lijst_maken', lijst: KT, toegang: true, master: 'geheim' }, '10.0.6.2');
ok(kt.ok && kt.toegang === true && kt.verloopt === '2027-01-08T01:00:00.000Z', 'toegang: open tot en met de toetsdag (' + kt.verloopt + ')');
r = await roep({ actie: 'lijst_ophalen', code: kt.code }, '10.0.6.3');
ok(r.ok && r.lijst.toegang === true, 'toegang: kind ziet dat de code toegang geeft');
const gewoon = await roep({ actie: 'lijst_maken', lijst: KT }, '10.0.6.4');
r = await roep({ actie: 'lijst_ophalen', code: gewoon.code }, '10.0.6.3');
ok(r.ok && r.lijst.toegang === false, 'toegang: gewone klascode geeft geen toegang');
r = await roep({ actie: 'lijst_maken', lijst: Object.assign({}, KT, { datum: '2026-12-20' }), toegang: true, master: 'geheim' }, '10.0.6.2');
ok(!r.ok && r.http === 400, 'toegang: toetsdatum in het verleden geweigerd');
r = await roep({ actie: 'lijst_maken', lijst: Object.assign({}, KT, { datum: '2027-06-01' }), toegang: true, master: 'geheim' }, '10.0.6.2');
ok(r.ok && Math.round((new Date(r.verloopt) - NU) / 864e5) === 30, 'toegang: hooguit 30 dagen open');
r = await roep({ actie: 'lijst_sluiten', code: kt.code, master: 'fout' }, '10.0.6.5');
ok(!r.ok && r.http === 403, 'dichtzetten: niet zonder master-code');
r = await roep({ actie: 'lijst_sluiten', code: kt.code, master: 'geheim' }, '10.0.6.5');
ok(r.ok && r.dicht, 'dichtzetten: met master-code');
NU = new Date(+NU + 1000);
r = await roep({ actie: 'lijst_ophalen', code: kt.code }, '10.0.6.6');
ok(!r.ok && r.http === 404, 'dichtzetten: daarna werkt de code niet meer');
r = await roep({ actie: 'lijst_sluiten', code: kt.code, master: 'geheim' }, '10.0.6.5');
ok(!r.ok && r.http === 404, 'dichtzetten: tweede keer meldt dat hij al dicht is');
for (let i = 0; i < KLASLIJST.MASTER_FOUT; i++) await roep({ actie: 'lijst_sluiten', code: kt.code, master: 'raad' + i }, '10.0.7.1');
r = await roep({ actie: 'lijst_maken', lijst: KT, toegang: true, master: 'geheim' }, '10.0.7.1');
ok(!r.ok && r.http === 429, `master-code: na ${KLASLIJST.MASTER_FOUT} foute pogingen per uur afgeremd`);
ok(await klMasterKlopt('wat dan ook') === false && await klMasterKlopt('') === false, 'master-code: echte controle (PBKDF2) weigert een foute code');
const EIGEN = { zout: '00ff', rondes: 1000, hash: '' };
{ const sl = await crypto.subtle.importKey('raw', new TextEncoder().encode('proef'), 'PBKDF2', false, ['deriveBits']);
  EIGEN.hash = [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array([0, 255]), iterations: 1000 }, sl, 256))].map(x => x.toString(16).padStart(2, '0')).join(''); }
ok(await klMasterKlopt(' Proef ', EIGEN) === true, 'master-code: zelfde controle als master.js (spaties en hoofdletters maken niet uit)');
const rijT = (await q('select * from prive.klaslijsten where toegang'))[0];
ok(rijT && Object.keys(rijT).sort().join() === 'aangemaakt,app,datum,gebied,hash,items,titel,toegang,verloopt', 'database: klastoegang bewaart geen extra gegevens');

// niet via de API bereikbaar
const pr = await q("select has_table_privilege('anon','prive.klaslijsten','select') a, has_table_privilege('authenticated','prive.klaslijsten','select') b");
ok(!pr[0].a && !pr[0].b, 'database: tabel niet leesbaar voor anon/authenticated');

console.log(`\nklaslijsttest: ${goed} goed, ${fouten} fout`);
process.exit(fouten ? 1 : 0);
