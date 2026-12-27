// Voorleesopnames kleiner opslaan (thread 20, 25-12-2026): de bucket "stem" in Supabase zit boven het gratis deel (1,1 GB).
// De opnames van Google zijn mp3 32 kbps mono 24 kHz. Naar 24 kbps scheelt ongeveer een kwart. Niet lager: bij 16 kbps snijdt mp3
// de hoge tonen af (rond 5,6 kHz), en dat hoor je bij s, f en th in dictee en Engels (keuring 16, 25-12).
// Werkwijze, in kleine porties, zodat er nooit alles dubbel in Supabase staat:
//  1. lijst de mp3's in de bucket (nl/ en en/), sla bestanden over die al klein zijn (<= 28 kbps);
//  2. per portie: download de originelen, pak ze in (tar.gz) en zet ze als bijlage bij de GitHub-release "stem-origineel"
//     van deze repo. Zo kan een portie terug (zie --terug). Deze repo is openbaar, maar dat geeft niets prijs: het zijn
//     dezelfde mp3's die nu al openbaar in de bucket staan (de app haalt ze zonder inloggen op);
//  3. pas daarna hercoderen met ffmpeg naar 24 kbps en in Supabase overschrijven (zelfde pad, dus de apps merken niets).
// Er gaat geen tekst en niets over kinderen heen en weer: alleen de mp3-bestanden zelf.
//   node tools/stem-verkleinen.mjs --droog                 alleen tellen: hoeveel bestanden, hoe groot, wat het zou schelen
//   node tools/stem-verkleinen.mjs --porties 5 --portie 400 hercoderen, 5 porties van 400 bestanden
//   node tools/stem-verkleinen.mjs --terug <asset-naam>    een portie terugzetten uit de release
// Nodig: SUPABASE_ACCESS_TOKEN en SUPABASE_PROJECT_REF (de service-sleutel wordt opgehaald, niet bewaard), GITHUB_TOKEN
// en GITHUB_REPOSITORY voor de release, en ffmpeg/ffprobe.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DROOG = process.argv.includes('--droog');
const PORTIES = +arg('--porties', 1), PORTIE = +arg('--portie', 400), KBPS = +arg('--kbps', 24), TERUG = arg('--terug', '');
if (!/^\d+$/.test(String(arg('--kbps', 24))) || KBPS < 24) { console.error('--kbps moet een heel getal van minstens 24 zijn (keuring 16)'); process.exit(1); }
const REF = process.env.SUPABASE_PROJECT_REF, TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
if (!REF || !TOKEN) { console.log('SUPABASE_PROJECT_REF en SUPABASE_ACCESS_TOKEN nodig.'); process.exit(1); }
const URLB = `https://${REF}.supabase.co`;
const samenvatting = t => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n'); };
const mb = n => (n / 1048576).toFixed(1) + ' MB';

// service-sleutel alleen in het geheugen van deze run
const sleutels = await (await fetch(`https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`, { headers: { Authorization: 'Bearer ' + TOKEN } })).json();
const SR = (Array.isArray(sleutels) ? sleutels : []).find(k => k.name === 'service_role')?.api_key;
if (!SR) { console.log('Service-sleutel niet gevonden.'); process.exit(1); }
const H = { Authorization: 'Bearer ' + SR, apikey: SR };

async function lijst(prefix) {
  const uit = [];
  for (let offset = 0; ; offset += 1000) {
    const r = await fetch(`${URLB}/storage/v1/object/list/stem`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }) });
    const j = await r.json(); if (!Array.isArray(j) || !j.length) break;
    for (const o of j) if (o.name && o.name.endsWith('.mp3')) uit.push({ pad: prefix + o.name, grootte: +(o.metadata?.size || 0) });
    if (j.length < 1000) break;
  }
  return uit;
}

// GitHub-release voor de originelen
const GH = { Authorization: 'Bearer ' + (process.env.GITHUB_TOKEN || ''), Accept: 'application/vnd.github+json' };
const REPO = process.env.GITHUB_REPOSITORY || '';
async function release() {
  let r = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/stem-origineel`, { headers: GH });
  if (r.status === 404) r = await fetch(`https://api.github.com/repos/${REPO}/releases`, { method: 'POST', headers: GH,
    body: JSON.stringify({ tag_name: 'stem-origineel', name: 'Originele voorleesopnames (32 kbps), tijdelijk', body: 'Back-up van de voorleesopnames vóór het kleiner opslaan (tools/stem-verkleinen.mjs). Per portie één tar.gz. Mag weg als de kleinere opnames goed bevallen.', draft: false, prerelease: true }) });
  const j = await r.json(); if (!j.upload_url) throw new Error('release niet beschikbaar: ' + JSON.stringify(j).slice(0, 200));
  return j;
}

if (TERUG) {
  const rel = await release(); const a = (rel.assets || []).find(x => x.name === TERUG);
  if (!a) { console.log('Bijlage niet gevonden: ' + TERUG); process.exit(1); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stemterug-')), tgz = path.join(dir, TERUG);
  const r = await fetch(a.url, { headers: { ...GH, Accept: 'application/octet-stream' } }); fs.writeFileSync(tgz, Buffer.from(await r.arrayBuffer()));
  execFileSync('tar', ['-xzf', tgz, '-C', dir]);
  let n = 0;
  for (const taal of ['nl', 'en']) { const d = path.join(dir, taal); if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) { const u = await fetch(`${URLB}/storage/v1/object/stem/${taal}/${f}`, { method: 'PUT', headers: { ...H, 'Content-Type': 'audio/mpeg', 'x-upsert': 'true' }, body: fs.readFileSync(path.join(d, f)) }); if (u.ok) n++; } }
  samenvatting(`Teruggezet uit ${TERUG}: ${n} opnames.`); process.exit(0);
}

const alles = [...await lijst('nl/'), ...await lijst('en/')];
const totaal = alles.reduce((s, o) => s + o.grootte, 0);
samenvatting(`### Voorleesopnames\n\n- In de bucket: ${alles.length} opnames, samen ${mb(totaal)}.`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stem-'));
const kbpsVan = f => { try { return Math.round(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=bit_rate', '-of', 'csv=p=0', f]).toString().trim() / 1000); } catch (e) { return 0; } };
async function haal(o) { const r = await fetch(`${URLB}/storage/v1/object/stem/${o.pad}`, { headers: H }); if (!r.ok) return null; const f = path.join(dir, o.pad); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); return f; }

if (DROOG) {
  // steekproef van 200: hoeveel zijn nog groot, en wat zou hercoderen schelen
  const st = alles.filter((_, i) => i % Math.max(1, Math.floor(alles.length / 200)) === 0).slice(0, 200);
  let voor = 0, na = 0, groot = 0;
  for (const o of st) { const f = await haal(o); if (!f) continue; const k = kbpsVan(f); voor += fs.statSync(f).size;
    if (k > 28) { groot++; const g = f + '.k.mp3'; execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-ac', '1', '-ar', '24000', '-b:a', KBPS + 'k', g]); na += fs.statSync(g).size; } else na += fs.statSync(f).size; }
  const factor = voor ? na / voor : 1;
  samenvatting(`- Steekproef ${st.length}: ${groot} nog op 32 kbps. Na hercoderen naar ${KBPS} kbps: ${Math.round(100 * factor)}% van nu.\n- Verwacht na alles: ongeveer ${mb(totaal * factor)} (nu ${mb(totaal)}).`);
  process.exit(0);
}

const rel = await release();
let gedaan = 0, bespaard = 0, porties = 0, fouten = 0;
// welke opnames al klein zijn, bewaard tussen de runs (actions/cache), zodat we niet elke run alles opnieuw downloaden
const KLEIN_PAD = arg('--klein', '.stem-klein.json');
let KLEIN = new Set(); try { KLEIN = new Set(JSON.parse(fs.readFileSync(KLEIN_PAD, 'utf8'))); } catch (e) { }
const bewaarKlein = () => { try { fs.writeFileSync(KLEIN_PAD, JSON.stringify([...KLEIN])); } catch (e) { } };
const teDoen = alles.filter(o => !KLEIN.has(o.pad));
let i = 0;
while (porties < PORTIES && i < teDoen.length) {
  const stuk = [];
  while (stuk.length < PORTIE && i < teDoen.length) { const o = teDoen[i++]; const f = await haal(o); if (!f) { fouten++; continue; } if (kbpsVan(f) > 20) stuk.push({ ...o, f }); else { KLEIN.add(o.pad); fs.rmSync(f); } }
  if (!stuk.length) break;
  // 1. originelen veilig in de release
  const naam = `stem-origineel-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')}-${String(i).padStart(6, '0')}.tar.gz`; // tijd tot op de seconde: i begint elke run weer bij 0
  const tgz = path.join(os.tmpdir(), naam);
  execFileSync('tar', ['-czf', tgz, '-C', dir, ...stuk.map(o => o.pad)]);
  const up = await fetch(rel.upload_url.replace(/\{.*\}$/, '') + '?name=' + encodeURIComponent(naam), { method: 'POST', headers: { ...GH, 'Content-Type': 'application/gzip' }, body: fs.readFileSync(tgz) });
  if (!up.ok) { samenvatting('- Back-up mislukt (' + up.status + ' ' + (await up.text()).slice(0, 200) + '), gestopt zonder iets te overschrijven.'); process.exit(1); }
  // 2. pas nu hercoderen en overschrijven
  for (const o of stuk) {
    const g = o.f + '.k.mp3';
    try { execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', o.f, '-ac', '1', '-ar', '24000', '-b:a', KBPS + 'k', g]); } catch (e) { fouten++; continue; }
    const nieuw = fs.readFileSync(g); if (nieuw.length >= fs.statSync(o.f).size) { KLEIN.add(o.pad); continue; }
    const r = await fetch(`${URLB}/storage/v1/object/stem/${o.pad}`, { method: 'PUT', headers: { ...H, 'Content-Type': 'audio/mpeg', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' }, body: nieuw });
    if (r.ok) { gedaan++; KLEIN.add(o.pad); bespaard += fs.statSync(o.f).size - nieuw.length; } else fouten++;
    fs.rmSync(o.f); fs.rmSync(g);
  }
  fs.rmSync(tgz); porties++; bewaarKlein();
}
bewaarKlein();
samenvatting(`- Hercodeerd naar ${KBPS} kbps: ${gedaan} opnames in ${porties} porties, ${mb(bespaard)} bespaard, ${fouten} fouten. Nog te doen: ongeveer ${teDoen.length - i}. Originelen: release stem-origineel.`);
