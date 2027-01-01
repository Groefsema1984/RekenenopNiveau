// Voorleesopnames van Supabase naar GitHub (Sander 31-12-2026: "Stem naar GitHub verhuizen", gratis en blijvend).
// Alleen zinnen uit de vaste teksten van de apps gaan naar GitHub (witte lijst, thread 19).
// Stap 1, alleen tellen: welke opnames in de bucket "stem" gebruiken de apps nog, en hoe groot wordt dat per site?
// Een GitHub-site mag hooguit 1 GB zijn, daarom verdelen we de opnames op de eerste letter van de sleutel over SITES.
// Er verandert niets: dit script leest alleen de lijst van de bucket en een lijst zinnen uit de apps.
//   STEM_ALLES=1 node tools/stem-inlezen.mjs --droog --dump zinnen.json     alle zinnen uit de apps (ook niveau 5+)
//   node tools/stem-github.mjs --zinnen zinnen.json [--sparen 14]           tellen
// --sparen: opnames die jonger zijn dan zoveel dagen tellen altijd als gebruikt. Digitaal, Economie en de quiz staan
// (nog) niet in de zinnenlijst; die nemen hun zinnen op als een kind ze hoort, dus hun opnames zijn meestal jong.
// Nodig: SUPABASE_ACCESS_TOKEN en SUPABASE_PROJECT_REF (de service-sleutel wordt opgehaald, niet bewaard).
import fs from 'node:fs';
import crypto from 'node:crypto';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ZINNEN = arg('--zinnen', ''), SPAREN = +arg('--sparen', 14);
// moet gelijk blijven aan STEMMEN, schoneZin en stemSleutel in platform/supabase/functions/_shared/handlers.js
export const STEMMEN = { nl: 'nl-NL-Chirp3-HD-Aoede', en: 'en-GB-Chirp3-HD-Aoede' };
export const schoneZin = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
export const sleutelVan = (taal, t) => crypto.createHash('sha256').update(taal + '|' + STEMMEN[taal] + '|' + schoneZin(t)).digest('hex').slice(0, 32);
// verdeling over de sites: eerste hexteken van de sleutel
export const SITES = [{ naam: 'stem', van: '0', tot: '7' }, { naam: 'stem2', van: '8', tot: 'f' }];
export const siteVan = sleutel => SITES.find(s => sleutel[0] >= s.van && sleutel[0] <= s.tot)?.naam;

// verdeel: welke opnames gaan naar welke site (alleen witte lijst), welke blijven voorlopig in Supabase (jong, niet in de
// lijst: na 30 dagen weg, thread 19) en welke worden niet meer gebruikt. bestanden: [{taal, sleutel, grootte, gemaakt}].
export function verdeel(bestanden, gebruikt, grens) {
  const naar = {}; for (const s of SITES) naar[s.naam] = [];
  const jong = [], weg = [];
  for (const f of bestanden) {
    if (gebruikt.has(f.taal + '/' + f.sleutel)) naar[siteVan(f.sleutel)].push(f);
    else if (f.gemaakt > grens) jong.push(f);
    else weg.push(f);
  }
  return { naar, jong, weg };
}
async function main() {
  if (!ZINNEN || !fs.existsSync(ZINNEN)) { console.log('Gebruik: node tools/stem-github.mjs --zinnen zinnen.json [--sparen 14]'); process.exit(2); }
  const REF = process.env.SUPABASE_PROJECT_REF, TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
  if (!REF || !TOKEN) { console.log('SUPABASE_PROJECT_REF en SUPABASE_ACCESS_TOKEN nodig.'); process.exit(1); }
  const URLB = `https://${REF}.supabase.co`;
  const samenvatting = t => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n'); };
  const mb = n => (n / 1048576).toFixed(1) + ' MB';
  const sleutels = await (await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: 'Bearer ' + TOKEN } })).json();
  const SR = (Array.isArray(sleutels) ? sleutels : []).find(k => k.name === 'service_role')?.api_key;
  if (!SR) { console.log('Service-sleutel niet gevonden.'); process.exit(1); }
  const H = { Authorization: 'Bearer ' + SR, apikey: SR, 'Content-Type': 'application/json' };
  async function lijst(prefix) {
    const uit = [];
    for (let offset = 0; ; offset += 1000) {
      const r = await fetch(`${URLB}/storage/v1/object/list/stem`, { method: 'POST', headers: H,
        body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }) });
      const j = await r.json(); if (!Array.isArray(j) || !j.length) break;
      for (const o of j) if (o.name && o.name.endsWith('.mp3')) uit.push({ taal: prefix.slice(0, 2), sleutel: o.name.slice(0, -4), grootte: +(o.metadata?.size || 0), gemaakt: Date.parse(o.created_at || '') || 0 });
      if (j.length < 1000) break;
    }
    return uit;
  }
  const zinnen = JSON.parse(fs.readFileSync(ZINNEN, 'utf8'));
  const gebruikt = new Set(zinnen.filter(x => STEMMEN[x.taal]).map(x => x.taal + '/' + sleutelVan(x.taal, x.z)));
  const bestanden = [...await lijst('nl/'), ...await lijst('en/')];
  const grens = Date.now() - SPAREN * 864e5;
  const v = verdeel(bestanden, gebruikt, grens), som = l => ({ n: l.length, b: l.reduce((n, f) => n + f.grootte, 0) });
  const tel = {}; for (const s of SITES) tel[s.naam] = som(v.naar[s.naam]);
  const jong = som(v.jong), weg = som(v.weg), inLijst = SITES.reduce((n, s) => n + tel[s.naam].n, 0);
  const totaal = bestanden.reduce((n, f) => n + f.grootte, 0);
  samenvatting(`## Voorleesopnames tellen (er is niets veranderd)\n`);
  samenvatting(`- In de bucket: ${bestanden.length} opnames, ${mb(totaal)}`);
  samenvatting(`- Zinnen in de apps: ${gebruikt.size}, waarvan ${inLijst} met een opname`);
  samenvatting(`- Jonger dan ${SPAREN} dagen en niet in de lijst (blijft in Supabase, gaat niet naar GitHub): ${jong.n}, ${mb(jong.b)}`);
  samenvatting(`- Niet meer gebruikt: ${weg.n}, ${mb(weg.b)}`);
  for (const s of SITES) samenvatting(`- Naar ${s.naam}.op-niveau.nl (sleutel ${s.van}-${s.tot}): ${tel[s.naam].n} opnames, ${mb(tel[s.naam].b)} (grens 1 GB)`);
}
if (process.argv[1] && import.meta.url === 'file://' + process.argv[1]) await main();
