// Testreeks voor de Op Niveau-rekenmachine (src/rekenmachine-kern.js).
// Elke regel: de toetsen die je indrukt (spatie ertussen) en wat er daarna op het scherm moet staan.
// Daarnaast een grote willekeurige vergelijking met een eigen rekenmodel.
// Draai: node tools/rekenmachinetest.js
'use strict';
const path = require('path');
require(path.resolve(__dirname, '../src/rekenmachine-kern.js'));
const RM = globalThis.OPN_RM;

const GEVALLEN = [
  // De fout uit Sanders filmpje: 25000 × 20 = 500.000, daarna : 10000 moet 50 zijn (niet 0,05).
  ['2 5 0 0 0 × 2 0 =', '500.000'],
  ['2 5 0 0 0 × 2 0 = : 1 0 0 0 0 =', '50'],
  ['2 5 0 0 0 × 2 0 = : 1 0 0 =', '5000'],
  ['1 0 0 0 0 0 0 =', '1.000.000'],
  ['1 0 0 0 0 0 0 = + 1 =', '1.000.001'],
  ['1 2 3 4 5 , 6 7 8 =', '12.345,678'],
  ['1 2 3 4 5 , 6 7 8 = × 2 =', '24.691,356'],
  ['1 2 3 4 =', '1234'],
  // Gewone bewerkingen
  ['7 + 5 =', '12'], ['7 − 5 =', '2'], ['5 − 7 =', '−2'], ['6 × 7 =', '42'], ['8 4 : 4 =', '21'], ['1 : 3 =', '0,333333333333'],
  ['2 : 3 =', '0,666666666667'], ['1 0 : 4 =', '2,5'], ['0 , 1 + 0 , 2 =', '0,3'], ['1 , 1 × 1 , 1 =', '1,21'], ['0 , 1 × 3 =', '0,3'],
  // Volgorde van bewerkingen
  ['2 + 3 × 4 =', '14'], ['( 2 + 3 ) × 4 =', '20'], ['1 0 − 4 − 3 =', '3'], ['1 0 0 : 1 0 : 2 =', '5'], ['8 : 2 × 4 =', '16'],
  ['2 + 3 × 4 − 6 : 2 =', '11'], ['( ( 2 + 3 ) × ( 4 − 1 ) ) =', '15'], ['2 × ( 3 + 4 ) =', '14'],
  // Negatief
  ['− 5 + 3 =', '−2'], ['− 5 × − 2 =', '10'], ['3 × − 2 =', '−6'], ['6 : − 3 =', '−2'], ['− ( 2 + 3 ) =', '−5'], ['2 − − 3 =', '5'],
  // Macht en kwadraat
  ['3 ² =', '9'], ['2 ^ 1 0 =', '1024'], ['2 ^ 3 ^ 2 =', '512'], ['− 3 ² =', '−9'], ['( − 3 ) ² =', '9'], ['2 ^ − 1 =', '0,5'],
  ['1 , 5 ² =', '2,25'], ['2 × 3 ² =', '18'], ['( 2 × 3 ) ² =', '36'], ['1 0 ^ 6 =', '1.000.000'], ['4 ^ 0 , 5 =', '2'], ['0 ^ 0 =', '1'],
  ['5 − 8 = ² =', '9'], ['5 − 8 = ^ 2 =', '9'], ['5 − 8 = × 2 =', '−6'],
  // Wortel
  ['√ 9 =', '3'], ['√ 2 =', '1,41421356237'], ['√ 9 + 7 =', '4'], ['√ 9 ) + 7 =', '10'], ['√ 9 + 1 6 =', '5'], ['√ 2 π =', '2,50662827463'], ['√ ( 9 + 7 ) =', '4'], ['√ ( 9 + 7 =', '4'], ['2 √ 9 =', '6'], ['√', '√('], ['√ ⌫', ''], ['3 ² ⌫', '3'], ['3 ² 5 =', '45'], ['3 ² , 5 =', '4,5'], ['2 ^ 2 ⌫', '2^'], ['3 ²', '3²'], ['8 : 2 ( 2 + 2 ) =', '1'], ['1 : 2 π =', '0,159154943092'], ['8 : 2 × ( 2 + 2 ) =', '16'], ['1 : 3 = × 3 ⌫ 3 =', '1'], ['5 − 1 0 = ^ ⌫ ^ 2 =', '25'], ['5 − 1 0 = ×', '(−5)×'], ['5 − 1 0 = ²', '(−5)²'], ['5 − 1 0 = ² =', '25'], ['5 − 1 0 =', '−5'],
  ['√ 1 6 ) × √ 4 =', '8'], ['√ √ 1 6 =', '2'], ['√ 0 =', '0'], ['√ 2 ² =', '2'], ['√ 0 , 2 5 =', '0,5'],
  // π en keer zonder teken
  ['π =', '3,14159265359'], ['2 π =', '6,28318530718'], ['2 × π × 5 =', '31,4159265359'], ['π × 3 ² =', '28,2743338823'], ['3 ( 4 + 1 ) =', '15'],
  ['( 2 + 1 ) ( 3 + 1 ) =', '12'], ['π ( 1 + 1 ) =', '6,28318530718'],
  // Doorrekenen en opnieuw beginnen
  ['5 + 5 = × 3 =', '30'], ['5 + 5 = 3 =', '3'], ['5 + 5 = , 5 =', '0,5'], ['5 + 5 = π =', '3,14159265359'], ['5 + 5 = − 3 =', '7'],
  ['5 + 5 = = =', '10'], ['1 : 3 = × 3 =', '1'], ['2 : 3 = × 3 =', '2'], ['1 0 0 0 0 : 8 = × 8 =', '10.000'],
  // Wissen
  ['1 2 3 ⌫ =', '12'], ['1 2 3 C 4 =', '4'], ['5 + 5 = ⌫', '1'], ['5 ⌫ ⌫ ⌫', ''], ['C', ''], ['=', ''], ['5 : 0 = ⌫', ''], ['5 : 0 = 3 =', '3'],
  // Komma
  [', 5 + 1 =', '1,5'], ['1 , , 5 =', '1,5'], ['1 , 5 , 2 =', '1,52'], ['3 , =', '3'], ['0 , 0 0 0 0 0 1 × 1 0 0 0 0 0 0 =', '1'],
  // Procent (de %-toets zit alleen in Rekenen op Niveau, de kern is gelijk)
  ['2 0 0 + 1 5 % =', '230'], ['2 0 0 − 1 5 % =', '170'], ['5 0 + 1 0 % =', '55'], ['2 0 0 × 1 5 % =', '30'], ['5 0 % =', '0,5'], ['2 0 0 : 5 0 % =', '400'], ['1 5 % + 5 =', '5,15'], ['1 0 0 + 1 0 % + 1 0 % =', '121'],
  // Fout
  ['5 : 0 =', 'Fout'], ['0 : 0 =', 'Fout'], ['√ ( − 4 ) =', 'Fout'], ['5 + =', '5'], ['5 + 5 = + =', '10'], ['× 5 =', 'Fout'], ['( ) =', 'Fout'], ['2 ) =', 'Fout'],
  ['9 9 9 9 9 9 9 9 ^ 9 =', 'Fout'], ['9 9 9 9 9 9 9 9 9 9 9 9 + 1 2 3 4 =', 'Fout'], ['9 9 9 9 9 9 9 9 9 9 9 + 1 =', '100.000.000.000'], ['1 0 ^ 1 1 =', '100.000.000.000'], ['5 : 0 = + 1', '+1'],
  // Scherm tijdens het typen
  ['2 5 0 0 0', '25.000'], ['2 5 0 0 0 × 2 0', '25.000×20'], ['1 2 3 4 , 5 6 7 8 9', '1234,56789'], ['2 5 0 0 0 × 2 0 = : 1 0 0 0 0', '500.000:10.000'],
];

let fout = 0;
function speel(reeks) { const rm = RM.nieuw(); for (const k of reeks.split(' ').filter(Boolean)) rm.druk(k); return rm.scherm(); }
for (const [reeks, verwacht] of GEVALLEN) {
  const uit = speel(reeks);
  if (uit !== verwacht) { fout++; console.log(`✗ ${reeks}  gaf "${uit}", verwacht "${verwacht}"`); }
}

// Willekeurige sommen: vergelijk met JavaScript zelf (zelfde voorrangsregels).
let seed = 12345; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
function getal() { const g = String(rnd(5) === 0 ? rnd(100000) : rnd(100)); return rnd(4) === 0 ? g + ',' + (1 + rnd(99)) : g; }
let vergeleken = 0;
for (let n = 0; n < 20000; n++) {
  const ops = ['+', '−', '×', ':'];
  let toets = [getal()], js = toets[0].replace(',', '.');
  for (let m = 0, lengte = 1 + rnd(4); m < lengte; m++) {
    const o = ops[rnd(4)], g = getal();
    toets.push(o, g); js += { '+': '+', '−': '-', '×': '*', ':': '/' }[o] + g.replace(',', '.');
  }
  let echt; try { echt = Function('"use strict";return (' + js + ')')(); } catch (e) { continue; }
  const rm = RM.nieuw();
  for (const t of toets) for (const k of t.split('')) rm.druk(k);
  rm.druk('=');
  const uit = rm.scherm();
  if (!isFinite(echt) || Math.abs(echt) >= 1e12) { if (uit !== 'Fout') { fout++; console.log(`✗ ${toets.join(' ')} gaf ${uit}, verwacht Fout`); } continue; }
  // Doorrekenen: uitkomst × 1 moet dezelfde uitkomst geven (de duizendtallenpunt mag nooit meetellen).
  rm.druk('×'); rm.druk('1'); rm.druk('='); const door = rm.scherm();
  const terug = parseFloat(uit.replace(/\./g, '').replace(',', '.').replace('−', '-'));
  const ok = Math.abs(terug - echt) <= 1e-9 * Math.max(1, Math.abs(echt));
  if (!ok || door !== uit) { fout++; if (fout < 20) console.log(`✗ ${toets.join(' ')} gaf ${uit} (door ${door}), echt ${echt}`); }
  vergeleken++;
}

console.log(`${GEVALLEN.length} vaste gevallen, ${vergeleken} willekeurige sommen met doorrekenen: ${fout ? fout + ' FOUT' : 'alles goed'}`);
process.exit(fout ? 1 : 0);
