// De witte lijst voor het getypte antwoord bij een melding (zie meldGegeven in regels.js). Elk vak heeft een eigen lijst
// (alleen de woordenschat van dat vak, ronde 3); die staat gzip + base64 in meldwoorden.js (gemaakt door
// tools/meldwoorden/maak.py) en wordt per vak één keer per functie uitgepakt. Een vak zonder lijst: niets gaat mee.
import { MELDWOORDEN_GZ } from './meldwoorden.js';
import { meldLijstUitTekst } from './regels.js';

const lijsten = new Map();
export function meldLijst(app) {
  const gz = Object.prototype.hasOwnProperty.call(MELDWOORDEN_GZ, app) ? MELDWOORDEN_GZ[app] : null;
  if (!gz) return Promise.resolve(null);
  if (!lijsten.has(app)) lijsten.set(app, (async () => {
    const bin = Uint8Array.from(atob(gz), c => c.charCodeAt(0));
    const tekst = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return meldLijstUitTekst(tekst);
  })().catch(e => { lijsten.delete(app); throw e; }));
  return lijsten.get(app);
}
