#!/usr/bin/env node
// Op Niveau · maandrapport twijfelvragen (zie KWALITEIT.md, punt 5)
// © 2026 Op Niveau. Alle rechten voorbehouden.
//
// Haalt uit de ouderomgeving per app op: vragen die kinderen met "Klopt deze vraag niet?" hebben gemeld, en
// opgavesjablonen waarvan de cijfers slecht zijn. Schrijft een Markdown-rapport zonder persoonsgegevens: alleen
// vraagteksten, opgavesleutels en aantallen. Claude kijkt het rapport elke maand na en vervangt de twijfelvragen.
//   SUPABASE_ACCESS_TOKEN=… SUPABASE_PROJECT_REF=… node platform/kwaliteit/maandrapport.mjs [uitvoer.md]
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { APPS } from '../supabase/functions/_shared/regels.js';
import { ITEM, LEEREFFECT_MIN, statsSql, meldSql, vraagSql, keuzeSql, onthoudSql, effectSql, beoordeelSjabloon, verwarrendeAfleiders, leereffectRegels } from '../supabase/functions/_shared/kwaliteit.js';

const NAAM = { rekenen: 'Rekenen', taal: 'Taal', engels: 'Engels', geschiedenis: 'Geschiedenis', burgerschap: 'Burgerschap', natuur: 'Natuur & Techniek', topo: 'Topo', verkeer: 'Verkeer', typen: 'Typen', woordjes: 'Woordjes' };
const REPO = { rekenen: 'rekentrainer', taal: 'taalopniveua', engels: 'engelsopniveau', geschiedenis: 'geschiedenisopniveau', burgerschap: 'burgerschapopniveau', natuur: 'natuurentechniekopniveau', topo: 'topoopniveau', verkeer: 'verkeeropniveau', typen: 'typenopniveau', woordjes: 'woordjesopniveau' };
const REDEN = { r_antwoord: 'goede antwoord klopt niet', r_meer: 'meer goede antwoorden', r_onduidelijk: 'vraag onduidelijk', r_taal: 'taalfout', r_werkt: 'vraag werkt niet', r_anders: 'iets anders (Typen)' };
const cel = s => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

// data: { app: { stats: [...], meldingen: [...] } } → Markdown
export function maakRapport(data, maand) {
  const uit = [`# Maandrapport vraagkwaliteit ${maand}`, '',
    `Gemelde vragen staan automatisch uit zodra ${ITEM.MELD_KINDEREN} of meer kinderen dezelfde vraag melden. Opgavesjablonen staan uit als de cijfers slecht zijn (minstens ${ITEM.MIN} pogingen). Werkwijze: KWALITEIT.md, punt 5. Bij elke vraag: nakijken met de nakijklijst, dan vervangen door een betere, of als hij klopt vrijgeven (VRIJGEGEVEN in src/kwaliteit.js).`, ''];
  let totaal = 0;
  for (const app of Object.keys(data)) {
    const { stats = [], meldingen = [], vragen = [], keuzes = [] } = data[app];
    const oordelen = stats.map(r => ({ sj: r.sj, ...beoordeelSjabloon(r) }));
    const blok = oordelen.filter(o => o.status === 'blok');
    const twijfel = oordelen.filter(o => o.status === 'actief' && o.n >= ITEM.MIN && o.p < 40).sort((a, b) => a.p - b.p).slice(0, 10);
    const meld = meldingen.slice().sort((a, b) => b.kinderen - a.kinderen || b.n - a.n);
    // per losse vraag (vc): uitgezet door de cijfers, en heel makkelijk (meer dan 97% goed, ook bij zwakke leerlingen)
    const vOordeel = vragen.map(r => ({ vc: r.vc, sj: r.sj, vt: r.vt, ...beoordeelSjabloon(r) }));
    const vBlok = vOordeel.filter(o => o.status === 'blok');
    const vMakkelijk = vOordeel.filter(o => o.status === 'actief' && o.n >= ITEM.MIN && o.p > 97).sort((a, b) => b.n - a.n).slice(0, 15);
    const afleiders = verwarrendeAfleiders(keuzes, vragen).slice(0, 20);
    if (!blok.length && !twijfel.length && !meld.length && !vBlok.length && !vMakkelijk.length && !afleiders.length) continue;
    totaal += blok.length + meld.length + vBlok.length + afleiders.length;
    uit.push(`## ${NAAM[app] || app} (repo ${REPO[app] || '?'})`, '');
    if (meld.length) {
      uit.push(`### Gemelde vragen (${meld.length})`, '', '| Status | Kinderen | Meldingen | Redenen | Opgave | Vraag | Goed antwoord in de app | Opties | Code |', '|---|---|---|---|---|---|---|---|---|');
      for (const m of meld) {
        const r = Object.keys(REDEN).filter(k => +m[k] > 0).map(k => `${REDEN[k]} ${m[k]}×`).join(', ');
        uit.push(`| ${m.kinderen >= ITEM.MELD_KINDEREN ? '**uit**' : 'aan'} | ${m.kinderen} | ${m.n}${+m.anoniem ? ` (${m.anoniem} zonder koppeling)` : ''} | ${cel(r)} | ${cel(m.sj)} (niveau ${cel(m.niv)}) | ${cel(m.vraag)} | ${cel(m.juist)} | ${cel(m.opties)} | ${cel(m.vc)} |`);
      }
      uit.push('');
    }
    if (blok.length) {
      uit.push(`### Uitgezet door de cijfers (${blok.length})`, '', '| Opgave | Pogingen | Goed | Reden |', '|---|---|---|---|');
      for (const o of blok) uit.push(`| ${cel(o.sj)} | ${o.n + o.skip} | ${o.p}% | ${cel(o.reden)} |`);
      uit.push('');
    }
    if (vBlok.length) {
      uit.push(`### Losse vragen uitgezet door de cijfers (${vBlok.length})`, '', '| Vraag | Opgave | Pogingen | Goed | Reden | Code |', '|---|---|---|---|---|---|');
      for (const o of vBlok) uit.push(`| ${cel(o.vt)} | ${cel(o.sj)} | ${o.n + o.skip} | ${o.p}% | ${cel(o.reden)} | ${cel(o.vc)} |`);
      uit.push('');
    }
    if (afleiders.length) {
      uit.push(`### Verwarrende afleiders (${afleiders.length}, nakijken)`, '', 'Eén foute keuze trekt een groot deel van de foute antwoorden, ook bij sterke leerlingen. Is die keuze ook goed te verdedigen, of staat de vraag onduidelijk?', '', '| Vraag | Gekozen foute keuze | Keer | Deel van de fouten | Waarvan sterke leerlingen | Code |', '|---|---|---|---|---|---|');
      for (const a of afleiders) uit.push(`| ${cel(a.vt)} | ${cel(a.kz)} | ${a.n} | ${a.aandeel}% | ${a.sterk}% | ${cel(a.vc)} |`);
      uit.push('');
    }
    if (vMakkelijk.length) {
      uit.push('### Erg makkelijke vragen (meer dan 97% goed)', '', 'Leren weinig op dit niveau: overweeg een moeilijkere variant of verplaats ze naar een lager niveau.', '', '| Vraag | Opgave | Pogingen | Goed |', '|---|---|---|---|');
      for (const o of vMakkelijk) uit.push(`| ${cel(o.vt)} | ${cel(o.sj)} | ${o.n} | ${o.p}% |`);
      uit.push('');
    }
    if (twijfel.length) {
      uit.push('### Opvallend vaak fout, nog aan (nakijken)', '', '| Opgave | Pogingen | Goed |', '|---|---|---|');
      for (const o of twijfel) uit.push(`| ${cel(o.sj)} | ${o.n} | ${o.p}% |`);
      uit.push('');
    }
  }
  if (uit.length < 5) uit.push('Deze maand geen twijfelvragen: niets gemeld en geen opgaven met slechte cijfers.', '');
  // leereffect (anoniem, alleen groepsgetallen vanaf LEEREFFECT_MIN kinderen)
  const effect = Object.keys(data).map(app => [app, leereffectRegels(data[app].onthoud, data[app].effect)]).filter(([, r]) => r.length);
  if (effect.length) { uit.push('## Leereffect', '', `Alleen groepsgetallen, pas vanaf ${LEEREFFECT_MIN} kinderen.`, ''); for (const [app, r] of effect) uit.push(`- **${NAAM[app] || app}**: ${r.join(' ')}`); uit.push(''); }
  return { tekst: uit.join('\n'), totaal };
}

async function query(sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${process.env.SUPABASE_PROJECT_REF}/database/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: sql }),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!process.env.SUPABASE_ACCESS_TOKEN || !process.env.SUPABASE_PROJECT_REF) { console.error('SUPABASE_ACCESS_TOKEN en SUPABASE_PROJECT_REF ontbreken'); process.exit(1); }
  const nu = new Date(), vorige = new Date(Date.UTC(nu.getUTCFullYear(), nu.getUTCMonth() - 1, 1));
  const maand = vorige.toISOString().slice(0, 7);
  const data = {};
  for (const app of APPS) data[app] = { stats: await query(statsSql(`'${app}'`)), meldingen: await query(meldSql(`'${app}'`)),
    vragen: await query(vraagSql(`'${app}'`)), keuzes: await query(keuzeSql(`'${app}'`)),
    onthoud: await query(onthoudSql(`'${app}'`)), effect: await query(effectSql(`'${app}'`)) };
  const label = process.env.MAAND || maand;
  const { tekst, totaal } = maakRapport(data, label);
  const bestand = process.argv[2] || `kwaliteit/rapporten/${label}.md`;
  mkdirSync(dirname(bestand), { recursive: true }); writeFileSync(bestand, tekst + '\n');
  console.log(`${bestand}: ${totaal} twijfelgevallen`);
  // los rapport per vak (voor de vakthreads), ook als er niets te melden is
  if (process.argv[3]) {
    mkdirSync(process.argv[3], { recursive: true });
    for (const app of APPS) writeFileSync(`${process.argv[3]}/${app}.md`, maakRapport({ [app]: data[app] }, `${label} · ${NAAM[app] || app}`).tekst + '\n');
  }
}
