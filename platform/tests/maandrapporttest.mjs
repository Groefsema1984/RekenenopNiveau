// Maandrapport twijfelvragen: zelfde SQL en regels als de server, op een echte (nagebootste) database
import { maakDb } from './testdb.mjs';
import { statsSql, meldSql, vraagSql, keuzeSql, sjabloonLijst, kansLijst, onthoudSql, effectSql, leereffectRegels } from '../supabase/functions/_shared/kwaliteit.js';
import { maakRapport } from '../kwaliteit/maandrapport.mjs';
let goed = 0, fout = 0; const ok = (c, t) => { if (c) { goed++; console.log('✓ ' + t); } else { fout++; console.log('✗ ' + t); } };
const { q } = await maakDb();
const ouder = (await q("insert into auth.users(email) values ('t@x.nl') returning id"))[0].id;
await q('insert into public.ouders(id) values ($1) on conflict do nothing', [ouder]);
const k1 = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Mila', 'groep 5') returning id", [ouder]))[0].id;
const k2 = (await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, 'Sem', 'groep 6') returning id", [ouder]))[0].id;
const ev = (k, eid, data) => q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [k, 'taal', eid, JSON.stringify(data)]);
for (let i = 0; i < 35; i++) await ev(k1, 'i' + i, { t: 'item', sj: 'S5.leestekens|mc', goed: i < 2, sec: 30, sterk: true });
await ev(k1, 'm1', { t: 'melding', vc: 'vq:abc', sj: 'S9.hoofdletters|mc', niv: 9, reden: 'antwoord', vraag: 'Welke zin is goed?', juist: 'In de middeleeuwen …', opties: 'a | b' });
await ev(k2, 'm2', { t: 'melding', vc: 'vq:abc', sj: 'S9.hoofdletters|mc', niv: 9, reden: 'taal', vraag: 'Welke zin is goed?', juist: 'In de middeleeuwen …', opties: 'a | b' });
// losse vragen (vc): één vraag die bijna iedereen fout heeft binnen een sjabloon dat verder goed gaat, één verwarrende
// afleider (sterke leerlingen kiezen dezelfde foute keuze), één heel makkelijke vraag
for (let i = 0; i < 40; i++) await ev(k1, 'a' + i, { t: 'item', sj: 'L5.hoofdzaak|mc', vc: 'vq:slecht', vt: 'Wat is de hoofdzaak van alinea 3?', goed: i < 3, sec: 20, sterk: i % 2 === 0, ...(i >= 3 ? { kz: i % 3 ? 'De bever bouwt een dam' : 'Bevers eten hout' } : {}) });
for (let i = 0; i < 40; i++) await ev(k2, 'b' + i, { t: 'item', sj: 'L5.hoofdzaak|mc', vc: 'vq:verwar', vt: 'Wat bedoelt de schrijver met "lastig"?', goed: i < 24, sec: 20, sterk: i % 2 === 0, ...(i >= 24 ? { kz: 'moeilijk' } : {}) });
for (let i = 0; i < 40; i++) await ev(k2, 'c' + i, { t: 'item', sj: 'L5.hoofdzaak|mc', vc: 'vq:makkelijk', vt: 'Welk woord is een dier?', goed: true, sec: 5, sterk: i % 2 === 0 });
await ev(k2, 'x1', { t: 'item', sj: 'L5.hoofdzaak|mc', vc: "vq:x'; drop", vt: 'kwaad', goed: false, kz: 'x' });
const vragen = await q(vraagSql("'taal'")), keuzes = await q(keuzeSql("'taal'"));
ok(vragen.length === 3 && vragen.every(v => /^vq:[a-z]+$/.test(v.vc)), 'per vraag geteld; ongeldige vraagcode genegeerd');
const lijst = sjabloonLijst(await q(statsSql("'taal'")), await q(meldSql("'taal'")), vragen);
ok(lijst.blok.includes('vq:slecht') && !lijst.blok.includes('vq:verwar') && !lijst.blok.includes('vq:makkelijk') && !lijst.blok.includes('L5.hoofdzaak|mc'), 'losse slechte vraag uit, de rest van het leerdoel blijft aan');
// 4.1: p-waarden per sjabloon voor de vraagkeuze, apart voor sterke en zwakke leerlingen, pas vanaf 20 pogingen per groep
for (let i = 0; i < 25; i++) await ev(k2, 'k' + i, { t: 'item', sj: 'K5.kans|open', goed: i < 20, sec: 20, sterk: false });
for (let i = 0; i < 10; i++) await ev(k1, 'ks' + i, { t: 'item', sj: 'K5.kans|open', goed: true, sec: 20, sterk: true });
const kans = sjabloonLijst(await q(statsSql("'taal'")), [], []).kans;
ok(kans['K5.kans|open'] && kans['K5.kans|open'].z === 80 && kans['K5.kans|open'].s === undefined, 'p-waarde zwakke leerlingen 80%, sterke nog te weinig pogingen');
ok(kans['S5.leestekens|mc'] && kans['S5.leestekens|mc'].s === 6, 'p-waarde sterke leerlingen bij een moeilijk sjabloon');
ok(JSON.stringify(kansLijst([{ sj: 'X|mc', sn: 5, sg: 5, zn: 3, zg: 1 }])) === '{}', 'weinig pogingen: geen p-waarde');
ok(!JSON.stringify(kans).includes(k1) && !JSON.stringify(kans).includes('Mila'), 'p-waarden zonder kind-id of naam');
const data = { taal: { stats: await q(statsSql("'taal'")), meldingen: await q(meldSql("'taal'")), vragen, keuzes }, rekenen: { stats: [], meldingen: [] } };
const { tekst, totaal } = maakRapport(data, '2026-12');
ok(totaal === 5, 'vijf twijfelgevallen: gemelde vraag, slecht sjabloon, slechte losse vraag en twee verwarrende afleiders');
ok(tekst.includes('Losse vragen uitgezet') && tekst.includes('Wat is de hoofdzaak van alinea 3?'), 'losse vraag met vraagtekst in het rapport');
ok(tekst.includes('Verwarrende afleiders') && tekst.includes('| moeilijk | 16 | 100% |'), 'verwarrende afleider met gekozen keuze en aandeel');
ok(tekst.includes('Erg makkelijke vragen') && tekst.includes('Welk woord is een dier?'), 'heel makkelijke vraag gesignaleerd');
ok(tekst.includes('| **uit** | 2 | 2 |') && tekst.includes('taalfout 1×'), 'gemelde vraag met aantal kinderen en redenen');
ok(tekst.includes('S5.leestekens\\|mc') && tekst.includes('bijna iedereen fout'), 'sjabloon met slechte cijfers in het rapport');
ok(!tekst.includes('Mila') && !tekst.includes('Sem') && !tekst.includes(k1), 'geen namen of kind-id in het rapport');
ok(!tekst.includes('## Rekenen'), 'app zonder twijfelgevallen niet in het rapport');
ok(maakRapport({ taal: { stats: [], meldingen: [] } }, '2026-12').tekst.includes('geen twijfelvragen'), 'lege maand: korte melding');
// leereffect: onthouden per herhaalstap en start/eindmeting met controle binnen het kind, pas vanaf 15 kinderen
const kids = [];
for (let i = 0; i < 16; i++) {   // hooguit 4 kinderen per ouder: elk kind een eigen ouder
  const o = (await q("insert into auth.users(email) values ($1) returning id", ['ouder' + i + '@x.nl']))[0].id;
  await q('insert into public.ouders(id) values ($1) on conflict do nothing', [o]);
  kids.push((await q("insert into public.kinderen(ouder_id, bijnaam, groep) values ($1, $2, 'groep 6') returning id", [o, 'K' + i]))[0].id);
}
for (let i = 0; i < 16; i++) {
  await q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [kids[i], 'rekenen', 'o' + i, JSON.stringify({ t: 'item', bron: 'onderhoud', h: 0, dg: 2, goed: i < 12, sj: 'X|open' })]);
  await q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [kids[i], 'rekenen', 'e' + i, JSON.stringify({ t: 'metingeffect', niv: 4, dagen: 30, geoefend: { n: 6, voor: 50, na: 75 }, niet: { n: 4, voor: 50, na: 60 } })]);
}
await q('insert into public.leer_events(kind_id, app, eid, data) values ($1, $2, $3, $4)', [kids[0], 'rekenen', 'o-h1', JSON.stringify({ t: 'item', bron: 'onderhoud', h: 1, goed: true })]);
const on = await q(onthoudSql("'rekenen'")), ef = await q(effectSql("'rekenen'"));
const regels = leereffectRegels(on, ef).join(' ');
ok(regels.includes('na 2 dagen 75% (16 kinderen)') && !regels.includes('na 7 dagen'), 'onthouden na 2 dagen 75%; stap met 1 kind niet getoond');
ok(regels.includes('geoefende leerdoelen +25 procentpunt, niet geoefende +10, verschil +15'), 'leereffect: groei geoefend min niet geoefend');
ok(leereffectRegels(on.map(r => ({ ...r, kinderen: 14 })), ef.map(r => ({ ...r, kinderen: 14 }))).length === 0, 'onder 15 kinderen: geen uitkomst');
const rap = maakRapport({ rekenen: { stats: [], meldingen: [], onthoud: on, effect: ef } }, '2026-12').tekst;
ok(rap.includes('## Leereffect') && rap.includes('**Rekenen**') && !rap.includes(kids[0]) && !/K1\b/.test(rap), 'leereffect in het maandrapport, zonder kind-id of bijnaam');
console.log(`\nMaandrapport: ${goed} goed, ${fout} fout.`);
process.exit(fout ? 1 : 0);
