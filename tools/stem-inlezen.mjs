// Stem Aoede 's nachts rustig inlezen (Sander 10-12: "kan je niet alles rustig laten inlezen?").
// Maakt in een browser van elke live vaksite met de gedeelde motor (Rekenen, Taal, N&T, Geschiedenis, Burgerschap, Engels)
// veel opgaven per leerdoel, neemt de tekst die de voorleesknop zou voorlezen en vraagt elke zin op bij de stemfunctie van
// Op Niveau. Vakken met een eigen motor (Verkeer, Topo, Typen) leveren hun zinnen als stem-zinnen.json:
// {vak, taal, zinnen:[{z, niv, n, taal?, groep?}]}; ontbreekt dat bestand, dan slaat het script dat vak over. Bestaande zinnen kosten niets;
// nieuwe zinnen gaan van de gewone daglimiet af (STEM_TEKENS_PER_DAG), dus het blijft binnen het gratis deel van Google.
// Volgorde: groep 3 alle vakken, groep 4 alle vakken, Taal en Begrijpend Lezen, Engels, de rest (zie FASE_VAK). Stopt bij MAX_TEKENS nieuwe tekens
// per nacht, of eerder als de server "vol" zegt. Er gaat alleen opgavetekst naar de server, niets over kinderen.
//   node tools/stem-inlezen.mjs [--max 15000] [--droog] [--dump zinnen.json]
import { chromium } from 'playwright';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MAX_TEKENS = +arg('--max', 15000);
// Kerstquiz en nieuwjaarsquiz van op-niveau.nl (thread 14, akkoord thread 20 op 10-12): pas NA het vakkenwerk van de nacht,
// met een eigen kleine grens, en alleen tot QUIZ_TOT. Zo schuift het inlezen van groep 3 Rekenen en Taal niet op.
const MAX_QUIZ = +arg('--max-quiz', 8000);
const QUIZ_TOT = process.env.QUIZ_TOT || '2026-12-21';
// Live tak (alvmdi) én de tak die bij de app-lancering live gaat (mgm9l0); dubbele zinnen vallen weg. Komma-lijst via QUIZ_BRON.
const QUIZ_BRON = (process.env.QUIZ_BRON || ['claude/project-thread-alvmdi', 'claude/project-thread-mgm9l0'].map(t => `https://raw.githubusercontent.com/Groefsema1984/doorsturen-op-niveau/${t}/app/`).join(',')).split(',').map(s => s.trim()).filter(Boolean);
const DROOG = process.argv.includes('--droog');
// zinnen die er al zijn, bewaard tussen de nachten (actions/cache), zodat we ze niet elke nacht opnieuw vragen
const BEKEND_PAD = arg('--bekend', '.stem-bekend.json');
const sleutel = (z, taal = 'nl') => createHash('sha1').update(taal + '|' + z).digest('hex').slice(0, 16);
let BEKEND = new Set(); try { BEKEND = new Set(JSON.parse(fs.readFileSync(BEKEND_PAD, 'utf8'))); } catch (e) { }
const bewaar = () => { try { fs.writeFileSync(BEKEND_PAD, JSON.stringify([...BEKEND])); } catch (e) { } };
const STEM = process.env.STEM_URL || 'https://pgdnappzbdlukhtjpkhk.supabase.co/functions/v1/stem';
// groep: niveau -> groep (3-8; 9 = klas 1). Motorvakken: niveau 1 = groep 3, niveau 2 = groep 4 (opnSchaal).
const MOTOR_GROEP = n => n + 2;
const VAKKEN = (process.env.STEM_VAKKEN ? JSON.parse(process.env.STEM_VAKKEN) : [
  { naam: 'Rekenen', url: 'https://rekenenopniveau.nl/' },
  { naam: 'Taal', url: 'https://taal-op-niveau.nl/' },
  { naam: 'Natuur en Techniek', url: 'https://op-niveau.nl/natuur-en-techniek/' },   // verhuisd 30-12 (thread 14)
  { naam: 'Geschiedenis', url: 'https://geschiedenisopniveau.nl/' },
  { naam: 'Burgerschap', url: 'https://op-niveau.nl/burgerschap/' },   // verhuisd 30-12 (thread 14)
  { naam: 'Engels', url: 'https://engelsopniveau.nl/' },
  { naam: 'Economie', url: 'https://op-niveau.nl/economie/' },   // verborgen vak (gezin Sander), zelfde motor; anders ruimt het opruimen zijn opnames op (tegencontrole 31)
  { naam: 'Digitaal', url: 'https://op-niveau.nl/digitaal/' },   // idem
  // eigen motor: lijst uit de app zelf (tools/stem-zinnen.js in die repo)
  { naam: 'Verkeer', lijst: 'https://op-niveau.nl/verkeer/stem-zinnen.json', groepen: [0, 3, 5, 7, 8, 9, 11] },   // niveau 1 = groep 3 en 4
  { naam: 'Topo', lijst: 'https://topoopniveau.nl/stem-zinnen.json' },
  { naam: 'Typen', lijst: 'https://typenopniveau.nl/stem-zinnen.json' },
  // Begrijpend Lezen: alles heeft al een vaste opname (tools/bl-stem in doorsturen-op-niveau, thread 6), dus niet hier.
]);
// Verhuisde vakken (thread 14, 31-12): doorsturen tools/verhuizen/vakken.json zegt welk vak al op op-niveau.nl/<map>/ staat
// (live:true). Een adres op het oude domein wordt dan vanzelf het nieuwe, zodat een verhuizing het inlezen niet meer breekt.
const VERHUIS = process.env.VERHUIS_URL || 'https://raw.githubusercontent.com/Groefsema1984/doorsturen-op-niveau/claude/project-thread-alvmdi/tools/verhuizen/vakken.json';
try {
  const r = await fetch(VERHUIS); if (!r.ok) throw new Error('http ' + r.status);
  const vh = await r.json();
  for (const v of VAKKEN) for (const [k, x] of Object.entries(vh)) {
    if (k.startsWith('_') || !x || !x.live || !x.oud || !x.map) continue;
    for (const veld of ['url', 'lijst']) {
      if (!v[veld]) continue; const u = new URL(v[veld]);
      if (u.hostname === x.oud || u.hostname === 'www.' + x.oud) { v[veld] = 'https://op-niveau.nl/' + x.map + '/' + u.pathname.replace(/^\//, ''); console.log(`${v.naam}: verhuisd, nu ${v[veld]}`); }
    }
  }
} catch (e) { console.log('Verhuislijst niet gelezen (' + (e.message || e) + '): de vaste adressen gelden.'); }
// Alleen vakken die thread 16 na de dubbele check en de nameting definitief groen meldt (Sander 14-12): STEM_GROEN is een
// komma-lijst met vaknamen (repository-variabele of invoer 'vakken'). Leeg of 'geen' = niets inlezen. 'alle' = alles.
const GROEN = String(process.env.STEM_GROEN ?? 'alle').split(',').map(s => s.trim()).filter(Boolean);
if (!GROEN.length || GROEN.includes('geen')) { console.log('Geen vak definitief groen (STEM_GROEN leeg): niets ingelezen.'); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, 'Geen vak definitief groen: niets ingelezen.\n'); process.exit(0); }
if (!GROEN.includes('alle')) { const voor = VAKKEN.map(v => v.naam); VAKKEN.splice(0, VAKKEN.length, ...VAKKEN.filter(v => GROEN.includes(v.naam))); console.log('Groen en dus in te lezen:', VAKKEN.map(v => v.naam).join(', ') || '(geen)', '| overgeslagen:', voor.filter(n => !GROEN.includes(n)).join(', ')); }
const PER_NIV = [120, 50, 30];   // opgaven per leerdoel voor niveau 1-4, 5-8, 9-12; lage niveaus: kleine getallen, dus veel vaker dezelfde zin

async function zinnenVan(browser, vak) {
  const p = await browser.newPage();
  await p.route(u => !u.href.startsWith(new URL(vak.url).origin), r => r.abort());   // niets naar buiten, alleen de site zelf
  await p.goto(vak.url + 'index.html', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(() => { try { if (typeof opnamesLaden === 'function') return opnamesLaden(); } catch (e) { } }).catch(() => { });   // Engels: lijst vaste opnames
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
          // Engels: stukken met hun taal (nl/en); andere vakken: alles Nederlands
          const stukken = typeof voorleesStukken === 'function' ? voorleesStukken() : [{ taal: 'nl', t: voorleesTekst() }];
          const knip = typeof aoedeZinnen === 'function' ? aoedeZinnen : zinnen;
          for (const st of stukken) knip(st.t).forEach(z => {
            z = z.replace(/\s+/g, ' ').trim(); if (!z || z.length > 300 || !/[A-Za-zÀ-ÿ0-9]/.test(z)) return;
            if (typeof heeftOpname === 'function' && heeftOpname(z, st.taal)) return;   // Engels: vaste opname, geen server nodig
            const k = st.taal + '|' + z, o = tel.get(k); if (o) { o.n++; o.niv = Math.min(o.niv, niv); } else tel.set(k, { n: 1, niv, z, taal: st.taal });
          });
        } catch (e) { }
      }
    }
    return [...tel.values()].map(o => ({ z: o.z, taal: o.taal, niv: o.niv, n: o.n }));
  }, PER_NIV);
  await p.close();
  // Opslag (25-12): zinnen die bij niveau 5 en hoger maar één keer voorkwamen (losse sommen met toevallige getallen) niet vooraf
  // inlezen; een kind dat zo'n zin krijgt, laat hem gewoon opnemen. Alles inlezen kan nog met STEM_ALLES=1.
  return lijst.filter(x => x.niv <= 4 || x.n >= 2 || process.env.STEM_ALLES).map(x => ({ ...x, groep: MOTOR_GROEP(x.niv), vak: vak.naam, origin: new URL(vak.url).origin }));
}

// Vakken met een eigen motor: stem-zinnen.json van de live site.
async function lijstVan(vak) {
  let j; try { const r = await fetch(vak.lijst); if (!r.ok) throw new Error('http ' + r.status); j = await r.json(); }
  catch (e) { console.log(`${vak.naam}: geen stem-zinnen.json (${e.message}), overgeslagen`); return []; }
  const g = n => (vak.groepen ? vak.groepen[n] : MOTOR_GROEP(n)) || 12;
  return (j.zinnen || []).filter(x => x && x.z && x.z.length <= 300)
    .map(x => ({ z: x.z, taal: x.taal || j.taal || 'nl', niv: x.niv || 12, n: x.n || 1, groep: x.groep || g(x.niv || 12), vak: vak.naam, origin: new URL(vak.lijst).origin }));
}

// Precies de zinnen die de knop "Lees voor" in app/kerst.js voorleest (voorleesVraag en de uitleg na het antwoord).
const zinnenUit = t => String(t).replace(/([.!?])\s+/g, '$1\n').split('\n').map(z => z.replace(/\s+/g, ' ').trim()).filter(z => z && z.length <= 300 && /[A-Za-zÀ-ÿ0-9]/.test(z));
async function quizZinnen() {
  if (new Date() > new Date(QUIZ_TOT + 'T23:59:59Z')) return [];
  const punt = t => /[.!?]$/.test(t) ? t : t + '.', tel = new Map();
  const zet = (t, niv, voorrang) => zinnenUit(t).forEach(z => { const o = tel.get(z); if (o) { o.n++; o.niv = Math.min(o.niv, niv); o.v = Math.min(o.v, voorrang); } else tel.set(z, { n: 1, niv, v: voorrang }); });
  for (const bron of QUIZ_BRON) for (const [bestand, naam, eerst] of [['kerst-vragen.js', 'KERST_VRAGEN', 0], ['nieuwjaar-vragen.js', 'NJ_VRAGEN', 2]]) {   // kerst eerst (nu live), nieuwjaar vanaf ~20-12
    let vragen = [];
    try { const r = await fetch(bron + bestand); if (!r.ok) throw new Error('http ' + r.status); vragen = new Function(await r.text() + ';return ' + naam)(); }
    catch (e) { console.log(`Quiz ${bron}${bestand}: niet op te halen (${e.message})`); continue; }
    for (const q of vragen) {
      const vraagTekst = q.vorm === 'wn' ? ['Waar of niet waar?', punt(q.vraag)] : [punt(q.vraag)].concat(q.vorm === 'mc' ? q.opties.map(punt) : []);
      zet(vraagTekst.join(' '), q.niv, eerst);   // eerst wat er bij "Lees voor" komt
      zet(['Goed zo!', 'Nu goed!', q.uitleg].join(' '), q.niv, eerst + 1);   // dan de uitleg
    }
    console.log(`Quiz ${bron}${bestand}: ${vragen.length} vragen`);
  }
  return [...tel].map(([z, o]) => ({ z, niv: o.niv, n: o.n, v: o.v, vak: 'Quiz', origin: 'https://op-niveau.nl' }))
    .sort((a, b) => a.v - b.v || a.niv - b.niv || b.n - a.n);
}

async function vraag(x) {
  const r = await fetch(STEM, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8', Origin: x.origin }, body: JSON.stringify({ t: x.z, taal: x.taal || 'nl', inlezen: true }) });
  let j = null; try { j = await r.json(); } catch (e) { }
  return j || { fout: 'http ' + r.status };
}

const browser = await chromium.launch();
let alle = [];
// Eén vak dat faalt (bijv. verhuisd naar op-niveau.nl/<vak>/) mag de nacht van de andere vakken niet stoppen (31-12).
const mislukt = [];
for (const v of VAKKEN) { let l; try { l = v.lijst ? await lijstVan(v) : await zinnenVan(browser, v); } catch (e) { console.log(`${v.naam}: OVERGESLAGEN (${String(e.message || e).split('\n')[0]})`); mislukt.push(v.naam); continue; } console.log(`${v.naam}: ${l.length} zinnen, ${l.reduce((n, x) => n + x.z.length, 0)} tekens`); alle = alle.concat(l); }
await browser.close();
// Volgorde (Sander 14-12 20:12): eerst groep 3 van ALLE vakken, dan groep 4 van alle vakken, dan de rest van Taal en
// Begrijpend Lezen, dan Engels, daarna langzaam de rest. Binnen een fase: laagste niveau eerst, vaak gebruikte zinnen eerst.
// Niveau 1 = groep 3, niveau 2 = groep 4.
const FASE_VAK = { Taal: 2, 'Begrijpend Lezen': 2, Engels: 3 };
const fase = x => (x.groep <= 3 ? 0 : x.groep === 4 ? 1 : (FASE_VAK[x.vak] ?? 4));
alle.forEach(x => { x.ronde = fase(x); });
alle.sort((a, b) => a.ronde - b.ronde || a.groep - b.groep || a.vak.localeCompare(b.vak) || b.n - a.n || a.z.length - b.z.length);
{ const per = {}; for (const x of alle) per[x.vak] = (per[x.vak] || 0) + x.z.length; console.log('Tekens per vak:', Object.entries(per).map(([v, t]) => `${v} ${t}`).join(', '));
  const pf = [0, 0, 0, 0, 0]; for (const x of alle) pf[x.ronde] += x.z.length; console.log('Tekens per fase (groep 3, groep 4, Taal/BL, Engels, rest):', pf.join(', ')); }
if (arg('--dump')) { fs.writeFileSync(arg('--dump'), JSON.stringify(alle.map(({ z, taal, vak, niv, groep, n }) => ({ z, taal, vak, niv, groep, n })))); console.log('Alle zinnen geschreven naar ' + arg('--dump')); }   // voor de voorleescheck
if (arg('--dump')) { fs.writeFileSync(arg('--dump'), JSON.stringify(alle.map(({ z, taal, vak, niv, groep, n }) => ({ z, taal, vak, niv, groep, n })))); console.log('Alle zinnen geschreven naar ' + arg('--dump')); }   // voor de voorleescheck
const totaal = alle.length; alle = alle.filter(x => !BEKEND.has(sleutel(x.z, x.taal)));
console.log(`Samen ${totaal} zinnen, waarvan ${totaal - alle.length} al eerder gedaan. Grens deze nacht: ${MAX_TEKENS} nieuwe tekens.`);
{ let t = 0; const per = {}; for (const x of alle) { if (t + x.z.length > MAX_TEKENS) break; t += x.z.length; per['groep ' + x.groep] = (per['groep ' + x.groep] || 0) + 1; }
  console.log('Deze nacht per groep (zinnen):', Object.entries(per).map(([n, k]) => `${n}: ${k}`).join(', ')); }
if (DROOG) process.exit(0);

const t0 = Date.now();
// --pauze: wachttijd na een nieuwe opname (gratis: 6500 ms, zo blijft het onder 600 nieuwe zinnen per uur per netwerk).
// --parallel: aantal zinnen tegelijk (versneld inlezen, alleen als de server-grenzen tijdelijk hoger staan).
const PAUZE = +arg('--pauze', 6500), PARALLEL = Math.max(1, +arg('--parallel', 1));
async function lees(lijst, grens, wat) {
  let nieuw = 0, bekend = 0, tekens = 0, mis = 0, opRij = 0, vol = false, stop = false, volgende = 0, gedaan = 0;
  async function werker() {
    while (!stop && volgende < lijst.length) {
      const i = volgende++, x = lijst[i];
      if (tekens + x.z.length > grens) { if (!stop) console.log(`${wat}: grens voor deze run bereikt.`); stop = true; break; }
      tekens += x.z.length;   // vooraf tellen, zodat parallelle werkers samen niet over de grens gaan
      const t1 = Date.now(); const j = await vraag(x);
      if (j.fout === 'vol') { if (!vol) console.log('Daglimiet van de server bereikt, morgen verder.'); vol = true; stop = true; tekens -= x.z.length; break; }
      // een fout (drukte bij Google, kort serverprobleem): even wachten en door; pas na 25 fouten op rij stoppen
      if (!j.url) { tekens -= x.z.length; mis++; opRij++; if (opRij > 25) { console.log('Te veel fouten op rij, gestopt:', j.fout); stop = true; } else await new Promise(r => setTimeout(r, Math.min(opRij, 10) * 30000)); continue; }
      opRij = 0;
      BEKEND.add(sleutel(x.z, x.taal));
      // een zin die al bestond komt binnen een paar honderd ms terug; een nieuwe opname duurt langer: dan even wachten
      if (Date.now() - t1 > 900) { nieuw++; if (PAUZE > 0) await new Promise(r => setTimeout(r, PAUZE)); }
      else bekend++;
      if (++gedaan % 500 === 0) { bewaar(); console.log(`… ${wat} ${gedaan}/${lijst.length} (groep ${x.groep}), nieuw ${nieuw}, al aanwezig ${bekend}, ${tekens} tekens`); }
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, werker));
  bewaar();
  return { nieuw, bekend, tekens, mis, vol, nogTe: Math.max(0, lijst.length - nieuw - bekend) };
}
const V = await lees(alle, MAX_TEKENS, 'Vakken');
let Q = null;
if (!V.vol && MAX_QUIZ > 0) {
  const quiz = (await quizZinnen()).filter(x => !BEKEND.has(sleutel(x.z)));
  if (quiz.length) { console.log(`Quiz: ${quiz.length} zinnen nog te doen, grens ${MAX_QUIZ} tekens.`); Q = await lees(quiz, MAX_QUIZ, 'Quiz'); }
}
const { nieuw, bekend, tekens, mis } = V;
const s = `Ingelezen: ${nieuw + bekend} zinnen (${tekens} tekens), waarvan ${nieuw} nieuw opgenomen, ${mis} fouten, ${Math.round((Date.now() - t0) / 60000)} min.`;
console.log(s);
const nogTe = V.nogTe;
const sq = Q ? `\nQuiz (kerst en nieuwjaar): ${Q.nieuw + Q.bekend} zinnen (${Q.tekens} tekens), ${Q.nieuw} nieuw, nog ongeveer ${Q.nogTe} te doen.` : '';
console.log(`Nog te doen: ongeveer ${nogTe} zinnen.` + sq);
if (process.env.GITHUB_STEP_SUMMARY) { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, s + `\nNog te doen: ongeveer ${nogTe} zinnen.\n` + sq + '\n'); }

// vak overgeslagen: run wel afmaken, maar rood melden zodat het opvalt
if (mislukt.length) { console.log('Overgeslagen vakken: ' + mislukt.join(', ')); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '\n**Overgeslagen vakken:** ' + mislukt.join(', ') + '\n'); process.exitCode = 1; }
