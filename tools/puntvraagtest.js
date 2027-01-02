// "Bedoel je 0975 of 0,975?" mag niet komen bij een getal dat met "0." begint (kwaliteitscontrole 31, V5.groeifactor).
// Bij 1.025 of 12.500 kan de punt een duizendtal zijn, dus daar blijft de vraag.
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/../src/ui.js', 'utf8');
const m = s.match(/Q\.puntGevraagd&&(\/[^\n]*?\$\/)\.test\(w\)/);
if (!m) { console.error('✗ regel met puntGevraagd niet gevonden in src/ui.js'); process.exit(1); }
const re = eval(m[1]);
let fout = 0;
const moet = (w, ja) => { if (re.test(w) !== ja) { fout++; console.error(`✗ ${w}: vraag ${ja ? 'verwacht' : 'niet verwacht'}`); } else console.log(`✓ ${w}: ${ja ? 'vraag' : 'geen vraag'}`); };
moet('0.975', false); moet('-0.975', false); moet('0.500', false);
moet('1.025', true); moet('12.500', true); moet('-1.025', true); moet('999.125', true);
moet('1.5', false); moet('1000.500', false);
process.exit(fout ? 1 : 0);
