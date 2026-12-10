// Stem Aoede 's nachts rustig inlezen (Sander 10-12: "kan je niet alles rustig laten inlezen?").
// Maakt in een browser van elke live vaksite (Rekenen, Taal) veel opgaven per leerdoel, neemt de tekst die de
// voorleesknop zou voorlezen en vraagt elke zin op bij de stemfunctie van Op Niveau. Bestaande zinnen kosten niets;
// nieuwe zinnen gaan van de gewone daglimiet af (STEM_TEKENS_PER_DAG), dus het blijft binnen het gratis deel van Google.
// Volgorde: laagste niveau eerst (groep 3, 4, ...), zinnen die vaak voorkomen eerst. Stopt bij MAX_TEKENS nieuwe tekens
// per nacht, of eerder als de server "vol" zegt. Er gaat alleen opgavetekst naar de server, niets over kinderen.
//   node tools/stem-inlezen.mjs [--max 15000] [--droog]
import { chromium } from 'playwright';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MAX_TEKENS = +arg('--max', 15000);
const DROOG = process.argv.includes('--droog');
// zinnen die er al zijn, bewaard tussen de nachten (actions/cache), zodat we ze niet elke nacht opnieuw vragen
const BEKEND_PAD = arg('--bekend', '.stem-bekend.json');
const sleutel = z => createHash('sha1').update('nl|' + z).digest('hex').slice(0, 16);
let BEKEND = new Set(); try { BEKEND = new Set(JSON.parse(fs.readFileSync(BEKEND_PAD, 'utf8'))); } catch (e) { }
const bewaar = () => { try { fs.writeFileSync(BEKEND_PAD, JSON.stringify([...BEKEND])); } catch (e) { } };
const STEM = process.env.STEM_URL || 'https://pgdnappzbdlukhtjpkhk.supabase.co/functions/v1/stem';
const VAKKEN = (process.env.STEM_VAKKEN ? JSON.parse(process.env.STEM_VAKKEN) : [
  { naam: 'Rekenen', url: 'https://rekenenopniveau.nl/' },
  { naam: 'Taal', url: 'https://taal-op-niveau.nl/' },
]);
const PER_NIV = [120, 50, 30];   // opgaven per leerdoel voor niveau 1-4, 5-8, 9-12; lage niveaus: kleine getallen, dus veel vaker dezelfde zin

async function zinnenVan(browser, vak) {
  const p = await browser.newPage();
  await p.route(u => !u.href.startsWith(new URL(vak.url).origin), r => r.abort());   // niets naar buiten, alleen de site zelf
  await p.goto(vak.url + 'index.html', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const lijst = await p.evaluate(([a, b, c]) => {
    const PER = n => (n <= 4 ? a : n <= 8 ? b : c);
    const tel = new Map();
    let host = document.getElementById('qbody'); if (!host) { host = document.createElement('div'); host.id = 'qbody'; host.style.display = 'none'; document.body.appendChild(host); }
    for (const ld of LDS) {
      const niv = ld.niv || 12;
      for (let i = 0; i < PER(niv); i++) for (const vorm of [undefined, 'mc']) {
        try {
          const it = maakItem(ld.id, { seed: 1000 + i * 7919, trede: 3, vorm });
          host.innerHTML = (typeof leeropdrachtHtml === 'function' ? leeropdrachtHtml(it) : '') + itemHtml(it);
          try { Q = { it }; } catch (e) { }
          aoedeZinnen(voorleesTekst()).forEach(z => {
            z = z.replace(/\s+/g, ' ').trim(); if (!z || z.length > 300 || !/[A-Za-zÀ-ÿ0-9]/.test(z)) return;
            const o = tel.get(z); if (o) { o.n++; o.niv = Math.min(o.niv, niv); } else tel.set(z, { n: 1, niv });
          });
        } catch (e) { }
      }
    }
    return [...tel].map(([z, o]) => ({ z, niv: o.niv, n: o.n }));
  }, PER_NIV);
  await p.close();
  return lijst.map(x => ({ ...x, vak: vak.naam, origin: new URL(vak.url).origin }));
}

async function vraag(x) {
  const r = await fetch(STEM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8', Origin: x.origin }, body: JSON.stringify({ t: x.z, taal: 'nl' }) });
  let j = null; try { j = await r.json(); } catch (e) { }
  return j || { fout: 'http ' + r.status };
}

const browser = await chromium.launch();
let alle = [];
for (const v of VAKKEN) { const l = await zinnenVan(browser, v); console.log(`${v.naam}: ${l.length} zinnen, ${l.reduce((n, x) => n + x.z.length, 0)} tekens`); alle = alle.concat(l); }
await browser.close();
alle.sort((a, b) => a.niv - b.niv || b.n - a.n || a.z.length - b.z.length);
const totaal = alle.length; alle = alle.filter(x => !BEKEND.has(sleutel(x.z)));
console.log(`Samen ${totaal} zinnen, waarvan ${totaal - alle.length} al eerder gedaan. Grens deze nacht: ${MAX_TEKENS} nieuwe tekens.`);
if (DROOG) process.exit(0);

let nieuw = 0, bekend = 0, tekens = 0, mis = 0; const t0 = Date.now();
for (let i = 0; i < alle.length; i++) {
  const x = alle[i];
  if (tekens + x.z.length > MAX_TEKENS) { console.log('Grens voor deze nacht bereikt.'); break; }
  const t1 = Date.now(); const j = await vraag(x);
  if (j.fout === 'vol') { console.log('Daglimiet van de server bereikt, morgen verder.'); break; }
  if (j.url) BEKEND.add(sleutel(x.z));
  if (!j.url) { mis++; if (mis > 25) { console.log('Te veel fouten, gestopt:', j.fout); break; } continue; }
  // Voorzichtig tellen: elke zin die we nog niet kenden telt mee voor de grens, ook als de server hem al had
  // (bijvoorbeeld omdat een kind hem overdag liet voorlezen). Zo blijft er overdag altijd genoeg over voor de kinderen.
  tekens += x.z.length;
  // een zin die al bestond komt binnen een paar honderd ms terug; een nieuwe opname duurt langer: dan even wachten
  if (Date.now() - t1 > 900) { nieuw++; await new Promise(r => setTimeout(r, 6500)); }   // max ~550 nieuwe per uur per netwerk
  else bekend++;
  if (i % 500 === 0) { bewaar(); console.log(`… ${i}/${alle.length} (niveau ${x.niv}), nieuw ${nieuw}, al aanwezig ${bekend}`); }
}
bewaar();
const s = `Ingelezen: ${nieuw + bekend} zinnen (${tekens} tekens), waarvan ${nieuw} nieuw opgenomen, ${mis} fouten, ${Math.round((Date.now() - t0) / 60000)} min.`;
console.log(s);
const nogTe = alle.length - nieuw - bekend;
console.log(`Nog te doen: ongeveer ${Math.max(0, nogTe)} zinnen.`);
if (process.env.GITHUB_STEP_SUMMARY) { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, s + `\nNog te doen: ongeveer ${Math.max(0, nogTe)} zinnen.\n`); }
