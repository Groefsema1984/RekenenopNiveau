// Test voor de stem naar GitHub (thread 19, 1-1-2027): alleen opnames van zinnen uit de vaste teksten van de apps (witte lijst)
// gaan naar stem.op-niveau.nl of stem2.op-niveau.nl; de sleutel en de verdeling zijn gelijk aan die van de server.
import { sleutelVan, siteVan, SITES, verdeel, wegNaRace, STEMMEN } from './stem-github.mjs';
import * as H from '../platform/supabase/functions/_shared/handlers.js';
let fout = 0; const ok = (c, t) => { console.log((c ? '✓ ' : '✗ ') + t); if (!c) fout++; };
ok(JSON.stringify(STEMMEN) === JSON.stringify(H.STEMMEN), 'stemmen gelijk aan de server');
for (const [taal, z] of [['nl', 'Hoeveel is  7 keer 8?'], ['en', ' The cat sat. '], ['nl', 'Wat is de hoofdstad van Nederland?']])
  ok(sleutelVan(taal, z) === await H.stemSleutel(taal, H.schoneZin(z)), `sleutel gelijk aan de server: ${taal} "${z.trim()}"`);
ok(SITES.length === H.STEM_SITES.length && SITES.every((s, i) => H.STEM_SITES[i].host === s.naam + '.op-niveau.nl' && H.STEM_SITES[i].van === s.van && H.STEM_SITES[i].tot === s.tot), 'sites gelijk aan de server');
for (const c of '0123456789abcdef') { const k = c + '0'.repeat(31); ok(H.stemGhUrl('nl/' + k + '.mp3') === 'https://' + siteVan(k) + '.op-niveau.nl/nl/' + k + '.mp3', 'sleutel met ' + c + ' naar ' + siteVan(k)); }
const k1 = sleutelVan('nl', 'Hoeveel is 7 keer 8?'), k2 = sleutelVan('nl', 'Goed zo, Pim!'), k3 = sleutelVan('nl', 'Een oude zin.');
const nu = Date.now(), grens = nu - 14 * 864e5;
const v = verdeel([{ taal: 'nl', sleutel: k1, grootte: 10, gemaakt: 0 }, { taal: 'nl', sleutel: k2, grootte: 10, gemaakt: nu }, { taal: 'nl', sleutel: k3, grootte: 10, gemaakt: 0 }, { taal: 'en', sleutel: k1, grootte: 10, gemaakt: 0 }],
  new Set(['nl/' + k1]), grens);
const naar = Object.values(v.naar).flat();
ok(naar.length === 1 && naar[0].sleutel === k1 && naar[0].taal === 'nl', 'alleen de zin uit de witte lijst gaat naar GitHub (ook niet dezelfde sleutel in een andere taal)');
ok(v.jong.length === 1 && v.jong[0].sleutel === k2, 'een jonge opname buiten de lijst (zoals vrije tekst) blijft in Supabase en gaat niet mee');
ok(v.weg.length === 2, 'oude opnames buiten de lijst worden niet meer gebruikt');
// opruimen stap 3 (keuring 16): een opname die na stap 2 opnieuw is gemaakt, blijft staan; wat al weg is, slaan we over
{ const T = Date.parse('2027-01-02T10:00:00Z'), nu = new Map([['nl/aa.mp3', T - 5e3], ['nl/bb.mp3', T + 5e3]]);
  const w = wegNaRace(['nl/aa.mp3', 'nl/bb.mp3', 'nl/cc.mp3'], nu, T);
  ok(w.length === 1 && w[0] === 'nl/aa.mp3', 'opruimen: opnieuw opgenomen opname (na stap 2) blijft staan'); }
console.log(fout ? `\n${fout} fout` : '\nStem naar GitHub: alles goed'); process.exit(fout ? 1 : 0);
