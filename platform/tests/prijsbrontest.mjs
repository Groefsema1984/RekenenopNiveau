// Eén bron voor alle prijzen: de server (regels.js). Deze test faalt zodra een kopie of een pagina een ander bedrag toont.
// Controleert: platform/site (portaal) en de live site op-niveau.nl (repo doorsturen-op-niveau).
// Draaien: node platform/tests/prijsbrontest.mjs
//   OPNIVEAU_DIR=/pad/naar/doorsturen-op-niveau  → een lokale map gebruiken in plaats van GitHub
//   OPNIVEAU_OVERSLAAN=1                         → alleen platform/site (zonder internet)
// © 2026 Op Niveau
import { readFileSync, existsSync } from 'node:fs';
import * as R from '../supabase/functions/_shared/regels.js';

let goed = 0, fout = 0;
const ok = (v, msg) => { if (v) { goed++; console.log('  ✓ ' + msg); } else { fout++; console.log('  ✗ ' + msg); } };
const gelijk = (a, b, msg) => { const g = JSON.stringify(a) === JSON.stringify(b); ok(g, msg + (g ? '' : `\n      verwacht ${JSON.stringify(b)}\n      gekregen ${JSON.stringify(a)}`)); };
const centen = b => Math.round(parseFloat(b) * 100);
const euro = c => '€' + (c / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');

// ---------- alle bedragen die een ouder mag zien, berekend uit de server ----------
const NIEUW = ['compleet', 'rekenen', 'taal', 'topo', 'engels', 'lezen'];   // de keuzes voor nieuwe klanten
const toegestaan = new Set([euro(centen(R.PROEF.bedrag)), euro(centen(R.AANKOPEN.typen.bedrag)), euro(centen(R.CADEAU.bedrag))]);
for (const pk of NIEUW) {
  const per = {};
  for (const plan of ['maand', 'jaar']) for (let n = 1; n <= R.MAX_KINDEREN; n++) {
    const t = R.tarief(pk, plan, n, []);
    toegestaan.add(euro(centen(t.bedrag)));
    per[plan + n] = centen(t.bedrag);
    toegestaan.add(euro(Math.round(centen(R.PRIJZEN[pk][plan]) * (1 - R.GEZINSKORTING[n - 1]))));   // prijs per kind
  }
  for (let n = 1; n <= R.MAX_KINDEREN; n++) {   // jaarbesparing: 12 × per maand tegenover per jaar
    toegestaan.add(euro(12 * per['maand' + n]));
    toegestaan.add(euro(12 * per['maand' + n] - per['jaar' + n]));
  }
}

// bedragen in een pagina die geen prijs zijn (rekenvragen in de demo e.d.), per bestand
const GEEN_PRIJS = { 'index.html': ['€20', '€55', '€60', '€80', '€240'] };   // €240: voorbeeldvraag fiets in de nieuwe voorpagina

function bedragenIn(html) {
  const tekst = html.replace(/<script[\s\S]*?<\/script>/g, ' ');
  return [...new Set((tekst.match(/€\s?\d+(?:[.,]\d{2})?/g) || []).map(b => b.replace(/\s/g, '').replace(/\.$/, '').replace('.', ',')))];
}
function controleerPagina(naam, html, bron) {
  const vreemd = bedragenIn(html).filter(b => !toegestaan.has(b) && !(GEEN_PRIJS[naam] || []).includes(b));
  gelijk(vreemd, [], `${bron} ${naam}: elk bedrag komt van de server`);
}
function laadTarieven(code, namen) { try { return new Function(code + '; return { ' + namen.join(', ') + ' };')(); } catch (e) { return null; } }

// ---------- 1. platform/site (bron van het portaal) ----------
console.log('platform/site');
const site = p => readFileSync(new URL('../site/' + p, import.meta.url), 'utf8');
{
  const T = laadTarieven(site('js/tarieven.js'), ['TARIEVEN', 'gezinsprijs']);
  gelijk([T.TARIEVEN.pakketten, T.TARIEVEN.korting, T.TARIEVEN.proefDagen, T.TARIEVEN.staffel], [R.PRIJZEN, R.GEZINSKORTING, R.PROEF.dagen, R.STAFFEL], 'tarieven.js = regels.js');
  for (const p of ['prijzen.html', 'voorwaarden.html', 'account.html', 'index.html', 'cadeau.html']) if (existsSync(new URL('../site/' + p, import.meta.url))) controleerPagina(p, site(p), 'platform/site');
}

// ---------- 2. op-niveau.nl ----------
if (process.env.OPNIVEAU_OVERSLAAN) console.log('op-niveau.nl overgeslagen (OPNIVEAU_OVERSLAAN)');
else {
  const RAW = 'https://raw.githubusercontent.com/groefsema1984/doorsturen-op-niveau/HEAD/';
  const haal = async p => {
    if (process.env.OPNIVEAU_DIR) return readFileSync(process.env.OPNIVEAU_DIR.replace(/\/$/, '') + '/' + p, 'utf8');
    for (let i = 0; i < 3; i++) { try { const r = await fetch(RAW + p, { cache: 'no-store' }); if (r.ok) return await r.text(); if (r.status === 404) return null; } catch (e) { /* opnieuw */ } await new Promise(z => setTimeout(z, 2000)); }
    throw new Error('kon ' + p + ' niet ophalen');
  };
  console.log('op-niveau.nl' + (process.env.OPNIVEAU_DIR ? ' (lokaal)' : ''));
  // portaalcode moet dezelfde zijn als hier (die rekent het bedrag van de aanmelding)
  for (const p of ['js/tarieven.js', 'js/portaal.js', 'js/prijzen.js']) {
    const daar = await haal(p);
    ok(daar === site(p), `${p} is gelijk aan platform/site`);
  }
  // eigen rekenhulp van op-niveau.nl
  const stCode = await haal('js/site-tarieven.js'); ok(stCode, 'js/site-tarieven.js gevonden op op-niveau.nl');
  const ST = laadTarieven(stCode || '', ['TARIEVEN', 'gezinsprijs']);
  if (ST) {
  gelijk([ST.TARIEVEN.compleet.maand, ST.TARIEVEN.compleet.jaar], [centen(R.PRIJZEN.compleet.maand), centen(R.PRIJZEN.compleet.jaar)], 'site-tarieven.js: Compleet = server');
  for (const vak of Object.keys(ST.TARIEVEN.apps)) gelijk([ST.TARIEVEN.eenVak.maand, ST.TARIEVEN.eenVak.jaar], [centen(R.PRIJZEN[vak].maand), centen(R.PRIJZEN[vak].jaar)], `site-tarieven.js: alleen ${vak} = server`);
  gelijk([ST.TARIEVEN.korting, ST.TARIEVEN.proefDagen, ST.TARIEVEN.typcursus], [R.GEZINSKORTING, R.PROEF.dagen, centen(R.AANKOPEN.typen.bedrag)], 'site-tarieven.js: gezinskorting, proefweek en typcursus = server');
  let zelfde = true;
  for (const k of ['compleet', ...Object.keys(ST.TARIEVEN.apps)]) for (const plan of ['maand', 'jaar']) for (let n = 1; n <= R.MAX_KINDEREN; n++)
    if (ST.gezinsprijs(k, plan, n).totaal !== centen(R.tarief(k, plan, n, []).bedrag)) { zelfde = false; console.log(`      ${k} ${plan} ${n} kind(eren): site ${ST.gezinsprijs(k, plan, n).totaal} server ${R.tarief(k, plan, n, []).bedrag}`); }
  ok(zelfde, 'rekenhulp op-niveau.nl rekent elke gezinsprijs hetzelfde als de server');
  } else ok(false, 'js/site-tarieven.js is te lezen');
  for (const p of ['prijzen.html', 'voorwaarden.html', 'account.html', 'index.html', 'cadeau.html']) { const h = await haal(p); if (h) controleerPagina(p, h, 'op-niveau.nl'); }
}

console.log(`\n${goed} goed, ${fout} fout`);
process.exit(fout ? 1 : 0);
