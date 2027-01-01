// Voorleesopnames van Supabase naar GitHub (Sander 31-12-2026: "Stem naar GitHub verhuizen", gratis en blijvend).
// Alleen zinnen uit de vaste teksten van de apps gaan naar GitHub (witte lijst, thread 19).
// Stap 1, alleen tellen: welke opnames in de bucket "stem" gebruiken de apps nog, en hoe groot wordt dat per site?
// Een GitHub-site mag hooguit 1 GB zijn, daarom verdelen we de opnames op de eerste letter van de sleutel over SITES.
// Er verandert niets: dit script leest alleen de lijst van de bucket en een lijst zinnen uit de apps.
//   STEM_ALLES=1 node tools/stem-inlezen.mjs --droog --dump zinnen.json     alle zinnen uit de apps (ook niveau 5+)
//   node tools/stem-github.mjs --zinnen zinnen.json [--sparen 14]           tellen
//   ... --opruim <map>     de opnames buiten de witte lijst die ouder zijn dan --sparen dagen: eerst versleuteld (met de
//                          publieke sleutel platform/tools/inrichten-sleutel.pem, thread 19) in <map> inpakken (de workflow zet
//                          dat als bijlage bij een release), dan de rij in prive.stem weg (SQL in <map>/weg.sql, de workflow
//                          voert die uit), pas daarna het bestand (zie --weg-bestanden)
//   node tools/stem-github.mjs --markeer markeer.sql   SQL die prive.stem.gh aanzet voor wat op de stemsites staat (index.json)
//   ... --weg-bestanden <map>   verwijdert de bestanden uit <map>/weg.json uit de bucket (na weg.sql)
// --sparen: opnames die jonger zijn dan zoveel dagen tellen altijd als gebruikt. Digitaal, Economie en de quiz staan
// (nog) niet in de zinnenlijst; die nemen hun zinnen op als een kind ze hoort, dus hun opnames zijn meestal jong.
// Nodig: SUPABASE_ACCESS_TOKEN en SUPABASE_PROJECT_REF (de service-sleutel wordt opgehaald, niet bewaard).
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ZINNEN = arg('--zinnen', ''), SPAREN = +arg('--sparen', 14), OPRUIM = arg('--opruim', ''), WEGB = arg('--weg-bestanden', ''), MARKEER = arg('--markeer', '');
// moet gelijk blijven aan STEMMEN, schoneZin en stemSleutel in platform/supabase/functions/_shared/handlers.js
export const STEMMEN = { nl: 'nl-NL-Chirp3-HD-Aoede', en: 'en-GB-Chirp3-HD-Aoede' };
export const schoneZin = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
export const sleutelVan = (taal, t) => crypto.createHash('sha256').update(taal + '|' + STEMMEN[taal] + '|' + schoneZin(t)).digest('hex').slice(0, 32);
// verdeling over de sites: eerste hexteken van de sleutel
export const SITES = [{ naam: 'stem', van: '0', tot: '7' }, { naam: 'stem2', van: '8', tot: 'f' }];
export const siteVan = sleutel => SITES.find(s => sleutel[0] >= s.van && sleutel[0] <= s.tot)?.naam;

// verdeel: welke opnames gaan naar welke site (alleen witte lijst), welke blijven voorlopig in Supabase (jong, niet in de
// lijst: na 30 dagen weg, thread 19) en welke worden niet meer gebruikt. bestanden: [{taal, sleutel, grootte, gemaakt}].
// stap 3: alleen wat nog in de bucket staat en niet na stap 2 opnieuw is opgenomen (nu: pad -> tijd bijgewerkt)
export function wegNaRace(weg, nu, sinds) { return weg.filter(p => nu.has(p) && nu.get(p) < sinds); }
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
  if (MARKEER) {   // alleen openbare index.json van de stemsites lezen; de workflow voert de SQL uit
    const alle = [];
    for (const s of SITES) {
      const r = await fetch(`https://${s.naam}.op-niveau.nl/index.json`, { cache: 'no-store' });
      if (!r.ok) { console.log(`${s.naam}.op-niveau.nl/index.json: http ${r.status}`); process.exit(1); }
      const l = (await r.json()).filter(p => /^(nl|en)\/[0-9a-f]{32}$/.test(p) && siteVan(p.slice(3)) === s.naam);
      console.log(`${s.naam}.op-niveau.nl: ${l.length} opnames`); alle.push(...l);
    }
    const k = [...new Set(alle.map(p => p.slice(3)))]; let sql = '';
    for (let i = 0; i < k.length; i += 2000) sql += `update prive.stem set gh = true where gh = false and sleutel in (${k.slice(i, i + 2000).map(x => "'" + x + "'").join(',')});\n`;
    fs.writeFileSync(MARKEER, sql || 'select 1;\n'); console.log(`Markeren: ${k.length} opnames op GitHub`); return;
  }
  if (!WEGB && (!ZINNEN || !fs.existsSync(ZINNEN))) { console.log('Gebruik: node tools/stem-github.mjs --zinnen zinnen.json [--sparen 14]'); process.exit(2); }
  const REF = process.env.SUPABASE_PROJECT_REF, TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
  if (!REF || !TOKEN) { console.log('SUPABASE_PROJECT_REF en SUPABASE_ACCESS_TOKEN nodig.'); process.exit(1); }
  const URLB = `https://${REF}.supabase.co`;
  const samenvatting = t => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n'); };
  const mb = n => (n / 1048576).toFixed(1) + ' MB';
  const sleutels = await (await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: 'Bearer ' + TOKEN } })).json();
  const SR = (Array.isArray(sleutels) ? sleutels : []).find(k => k.name === 'service_role')?.api_key;
  if (!SR) { console.log('Service-sleutel niet gevonden.'); process.exit(1); }
  const H = { Authorization: 'Bearer ' + SR, apikey: SR, 'Content-Type': 'application/json' };
  if (WEGB) {   // stap 3 van opruimen: de bestanden zelf (de rijen zijn dan al weg)
    // Race (keuring 16, 1-1-2027): vraagt een kind tussen stap 2 en 3 precies zo'n zin, dan maakt de server een nieuwe opname
    // met een nieuwe rij. Die mag niet weg. Daarom de bucket opnieuw lezen en alles overslaan wat na --sinds (de tijd vlak
    // vóór stap 2) is aangemaakt of bijgewerkt.
    const SINDS = Date.parse(arg('--sinds', ''));
    if (!(SINDS > 0)) { console.log('Gebruik: --weg-bestanden <map> --sinds <tijd vóór stap 2, ISO>'); process.exit(2); }
    const nu = new Map([...await lijst('nl/'), ...await lijst('en/')].map(f => [f.taal + '/' + f.sleutel + '.mp3', f.bijgewerkt]));
    const alles = JSON.parse(fs.readFileSync(path.join(WEGB, 'weg.json'), 'utf8')); let n = 0;
    const weg = wegNaRace(alles, nu, SINDS), over = alles.length - weg.length;
    for (let i = 0; i < weg.length; i += 500) {
      const r = await fetch(`${URLB}/storage/v1/object/stem`, { method: 'DELETE', headers: H, body: JSON.stringify({ prefixes: weg.slice(i, i + 500) }) });
      if (!r.ok) { console.log('Verwijderen mislukt: http ' + r.status + ' ' + (await r.text()).slice(0, 200)); process.exit(1); }
      n += (await r.json()).length;
    }
    samenvatting(`- Uit de bucket verwijderd: ${n} van ${alles.length} opnames` + (over ? ` (${over} overgeslagen: na stap 2 opnieuw opgenomen)` : '')); return;
  }
  async function lijst(prefix) {
    const uit = [];
    for (let offset = 0; ; offset += 1000) {
      const r = await fetch(`${URLB}/storage/v1/object/list/stem`, { method: 'POST', headers: H,
        body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }) });
      const j = await r.json(); if (!Array.isArray(j) || !j.length) break;
      for (const o of j) if (o.name && o.name.endsWith('.mp3')) uit.push({ taal: prefix.slice(0, 2), sleutel: o.name.slice(0, -4), grootte: +(o.metadata?.size || 0), gemaakt: Date.parse(o.created_at || '') || 0, bijgewerkt: Math.max(Date.parse(o.created_at || '') || 0, Date.parse(o.updated_at || '') || 0) });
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
  if (OPRUIM) {
    if (zinnen.length < 50000) { console.log(`Zinnenlijst te kort (${zinnen.length}): een vak is mislukt, dus ik ruim niets op.`); process.exit(1); }
    fs.mkdirSync(path.join(OPRUIM, 'opnames'), { recursive: true });
    // 8 tegelijk, met een tijdslimiet per opname en 3 pogingen (1-1-2027: één voor één en zonder limiet liep de run na 3 uur af).
    // Alleen wat echt in de reservekopie zit, gaat weg: een opname die niet op te halen is, blijft staan.
    const gehaaldL = []; let volgende = 0, mis = 0;
    const haal = async f => { for (let p = 0; p < 3; p++) { try {
      const r = await fetch(`${URLB}/storage/v1/object/public/stem/${f.taal}/${f.sleutel}.mp3`, { signal: AbortSignal.timeout(30000) });
      if (r.status === 404) return false; if (!r.ok) throw new Error('http ' + r.status);
      const b = Buffer.from(await r.arrayBuffer()); if (!b.length) throw new Error('leeg');
      fs.mkdirSync(path.join(OPRUIM, 'opnames', f.taal), { recursive: true });
      fs.writeFileSync(path.join(OPRUIM, 'opnames', f.taal, f.sleutel + '.mp3'), b); return true;
    } catch (e) { await new Promise(z => setTimeout(z, 1000 * (p + 1))) } } return false; };
    await Promise.all(Array.from({ length: 8 }, async () => { while (volgende < v.weg.length) { const f = v.weg[volgende++];
      if (await haal(f)) gehaaldL.push(f); else mis++;
      const k = gehaaldL.length + mis; if (k % 1000 === 0) console.log(`reservekopie: ${k} van ${v.weg.length} (${mis} niet op te halen)`); } }));
    const gehaald = gehaaldL.length;
    if (mis > v.weg.length * 0.01) { console.log(`${mis} van ${v.weg.length} opnames niet op te halen (meer dan 1%): mogelijk een storing bij de opslag, dus ik ruim niets op.`); process.exit(1); }
    const sleutelsWeg = gehaaldL.map(f => f.sleutel).filter(k => /^[0-9a-f]{32}$/.test(k));
    fs.writeFileSync(path.join(OPRUIM, 'weg.json'), JSON.stringify(gehaaldL.map(f => f.taal + '/' + f.sleutel + '.mp3')));
    fs.writeFileSync(path.join(OPRUIM, 'weg.sql'), sleutelsWeg.length ? `delete from prive.stem where gh = false and sleutel in (${sleutelsWeg.map(k => "'" + k + "'").join(',')});\n` : 'select 1;\n');
    samenvatting(`- Klaar om op te ruimen: ${v.weg.length} opnames (${mb(weg.b)}), ${gehaald} opgehaald voor de versleutelde reservekopie (alleen die gaan weg; ${mis} blijven staan)`);
  }
  const totaal = bestanden.reduce((n, f) => n + f.grootte, 0);
  samenvatting(`## Voorleesopnames tellen (er is niets veranderd)\n`);
  samenvatting(`- In de bucket: ${bestanden.length} opnames, ${mb(totaal)}`);
  samenvatting(`- Zinnen in de apps: ${gebruikt.size}, waarvan ${inLijst} met een opname`);
  samenvatting(`- Jonger dan ${SPAREN} dagen en niet in de lijst (blijft in Supabase, gaat niet naar GitHub): ${jong.n}, ${mb(jong.b)}`);
  samenvatting(`- Niet meer gebruikt: ${weg.n}, ${mb(weg.b)}`);
  for (const s of SITES) samenvatting(`- Naar ${s.naam}.op-niveau.nl (sleutel ${s.van}-${s.tot}): ${tel[s.naam].n} opnames, ${mb(tel[s.naam].b)} (grens 1 GB)`);
}
if (process.argv[1] && import.meta.url === 'file://' + process.argv[1]) await main();
