// Voorleesopnames kopiëren van Supabase naar een stemsite op GitHub Pages (Sander 31-12-2026, thread 19 1-1-2027).
// Draait in de repo van de stemsite zelf (op-niveau-stem of op-niveau-stem-2), zonder geheimen: de bucket "stem" is al
// openbaar en de site pusht met zijn eigen GITHUB_TOKEN. Alleen opnames van zinnen uit de vaste teksten van de apps (de
// witte lijst uit stem-inlezen --dump) gaan mee; vrije tekst komt nooit op GitHub.
//   node tools/stem-kopie.mjs --zinnen zinnen.json --site stem --doel ../site [--max 5000]
// Schrijft <doel>/<taal>/<sleutel>.mp3 voor elke opname die er nog niet staat, en <doel>/index.json: de sleutels die er nu
// staan (de server zet daarmee prive.stem.gh aan, zie stem-github.mjs --markeer).
import fs from 'node:fs';
import path from 'node:path';
import { sleutelVan, siteVan, STEMMEN } from './stem-github.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ZINNEN = arg('--zinnen', ''), SITE = arg('--site', ''), DOEL = arg('--doel', ''), MAX = +arg('--max', 5000);
const BRON = process.env.STEM_BRON || 'https://pgdnappzbdlukhtjpkhk.supabase.co/storage/v1/object/public/stem/';
if (!ZINNEN || !SITE || !DOEL) { console.log('Gebruik: node tools/stem-kopie.mjs --zinnen zinnen.json --site stem|stem2 --doel <map>'); process.exit(2); }
const samenvatting = t => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n'); };

const zinnen = JSON.parse(fs.readFileSync(ZINNEN, 'utf8'));
if (!Array.isArray(zinnen) || zinnen.length < 50000) { console.log(`Zinnenlijst te kort (${zinnen.length}): een vak is mislukt, dus ik kopieer niets.`); process.exit(1); }
const paden = [...new Set(zinnen.filter(x => STEMMEN[x.taal]).map(x => x.taal + '/' + sleutelVan(x.taal, x.z)))].filter(p => siteVan(p.slice(3)) === SITE).sort();
const nodig = paden.filter(p => !fs.existsSync(path.join(DOEL, p + '.mp3')));
let nieuw = 0, geen = 0, fout = 0;
async function haal(p) {
  for (let poging = 0; poging < 3; poging++) {
    try {
      const r = await fetch(BRON + p + '.mp3');
      if (r.status === 404 || r.status === 400) { geen++; return; }   // nog niet opgenomen
      if (!r.ok) throw new Error('http ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 200 || b.length > 1048576) { fout++; return; }
      fs.mkdirSync(path.join(DOEL, p.slice(0, 2)), { recursive: true }); fs.writeFileSync(path.join(DOEL, p + '.mp3'), b); nieuw++; return;
    } catch (e) { await new Promise(r => setTimeout(r, 2000 * (poging + 1))); }
  }
  fout++;
}
const rij = nodig.slice(0, MAX); let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => { while (i < rij.length) await haal(rij[i++]); }));
// index.json: alle opnames die nu op deze site staan
const staat = [];
for (const taal of Object.keys(STEMMEN)) { const d = path.join(DOEL, taal); if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (/^[0-9a-f]{32}\.mp3$/.test(f)) staat.push(taal + '/' + f.slice(0, 32)); }
fs.writeFileSync(path.join(DOEL, 'index.json'), JSON.stringify(staat.sort()));
samenvatting(`## Stem kopiëren naar ${SITE}.op-niveau.nl\n\n- Witte lijst voor deze site: ${paden.length} zinnen\n- Nog niet op de site: ${nodig.length}, deze keer ${rij.length} geprobeerd\n- Gekopieerd: ${nieuw}, nog niet opgenomen: ${geen}, mislukt: ${fout}\n- Nu op de site: ${staat.length}`);
if (fout > Math.max(20, rij.length * 0.05)) { console.log('Te veel mislukt.'); process.exit(1); }
