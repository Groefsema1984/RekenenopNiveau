// De witte lijst voor het getypte antwoord bij een melding (zie meldGegeven in regels.js). De lijst zelf staat
// gzip + base64 in meldwoorden.js (gemaakt door tools/meldwoorden/maak.py) en wordt één keer per functie uitgepakt.
import { MELDWOORDEN_GZ } from './meldwoorden.js';
import { meldLijstUitTekst } from './regels.js';

let lijst = null;
export function meldLijst() {
  if (!lijst) lijst = (async () => {
    const bin = Uint8Array.from(atob(MELDWOORDEN_GZ), c => c.charCodeAt(0));
    const tekst = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return meldLijstUitTekst(tekst);
  })().catch(e => { lijst = null; throw e; });
  return lijst;
}
